"""Generate an ATS-optimized, 2-page executive vector PDF resume from structured profile data."""

from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    HRFlowable,
    Image,
    KeepTogether,
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
PRIMARY_PDF = ROOT / "RESUME.pdf"
FRONTEND_PUBLIC_PDF = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME.pdf"
PHOTO_PATH = ROOT / "profile_image.jpg"

NAVY = colors.HexColor("#0B1F3A")
ACCENT = colors.HexColor("#0078D4")
ACCENT_DARK = colors.HexColor("#0F4C81")
TEAL = colors.HexColor("#0F766E")
SLATE = colors.HexColor("#1E293B")
BODY = colors.HexColor("#334155")
MUTED = colors.HexColor("#64748B")
BORDER = colors.HexColor("#CBD5E1")
PANEL = colors.HexColor("#F8FAFC")
TINT_BLUE = colors.HexColor("#EFF6FF")


def register_fonts():
    """Use crisp Calibri system TTF fonts when available, falling back cleanly to Helvetica."""
    win_fonts = Path(r"C:\Windows\Fonts")
    candidates = {
        "ResumeSans": win_fonts / "calibri.ttf",
        "ResumeSans-Bold": win_fonts / "calibrib.ttf",
        "ResumeSans-Italic": win_fonts / "calibrii.ttf",
        "ResumeSans-BoldItalic": win_fonts / "calibriz.ttf",
    }
    if all(path.is_file() for path in candidates.values()):
        for name, path in candidates.items():
            pdfmetrics.registerFont(TTFont(name, str(path)))
        pdfmetrics.registerFontFamily(
            "ResumeSans",
            normal="ResumeSans",
            bold="ResumeSans-Bold",
            italic="ResumeSans-Italic",
            boldItalic="ResumeSans-BoldItalic",
        )
        return {
            "regular": "ResumeSans",
            "bold": "ResumeSans-Bold",
            "italic": "ResumeSans-Italic",
        }
    return {
        "regular": "Helvetica",
        "bold": "Helvetica-Bold",
        "italic": "Helvetica-Oblique",
    }


def build_styles(fonts: dict):
    base = getSampleStyleSheet()
    reg, bold, ital = fonts["regular"], fonts["bold"], fonts["italic"]
    return {
        "name": ParagraphStyle(
            "ResumeName",
            parent=base["Normal"],
            fontName=bold,
            fontSize=22,
            leading=24,
            textColor=NAVY,
            spaceAfter=2,
        ),
        "role": ParagraphStyle(
            "ResumeRole",
            parent=base["Normal"],
            fontName=bold,
            fontSize=9.6,
            leading=12.5,
            textColor=ACCENT,
            spaceAfter=2,
        ),
        "tagline": ParagraphStyle(
            "ResumeTagline",
            parent=base["Normal"],
            fontName=ital,
            fontSize=8.8,
            leading=11.5,
            textColor=TEAL,
            spaceAfter=4,
        ),
        "contact": ParagraphStyle(
            "ResumeContact",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.6,
            leading=11.8,
            textColor=BODY,
        ),
        "kpi_val": ParagraphStyle(
            "KpiVal",
            parent=base["Normal"],
            fontName=bold,
            fontSize=11.5,
            leading=13,
            textColor=NAVY,
            alignment=TA_CENTER,
        ),
        "kpi_lbl": ParagraphStyle(
            "KpiLbl",
            parent=base["Normal"],
            fontName=reg,
            fontSize=7.6,
            leading=9.6,
            textColor=MUTED,
            alignment=TA_CENTER,
        ),
        "section": ParagraphStyle(
            "ResumeSection",
            parent=base["Normal"],
            fontName=bold,
            fontSize=10.2,
            leading=12.5,
            textColor=NAVY,
            spaceBefore=6,
            spaceAfter=1,
        ),
        "body": ParagraphStyle(
            "ResumeBody",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.9,
            leading=12.2,
            textColor=BODY,
            spaceAfter=2,
        ),
        "skill_cat": ParagraphStyle(
            "ResumeSkillCat",
            parent=base["Normal"],
            fontName=bold,
            fontSize=8.4,
            leading=11.2,
            textColor=NAVY,
        ),
        "skill_val": ParagraphStyle(
            "ResumeSkillVal",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.4,
            leading=11.2,
            textColor=BODY,
        ),
        "entry_title": ParagraphStyle(
            "EntryTitle",
            parent=base["Normal"],
            fontName=bold,
            fontSize=9.6,
            leading=11.8,
            textColor=NAVY,
        ),
        "entry_org": ParagraphStyle(
            "EntryOrg",
            parent=base["Normal"],
            fontName=bold,
            fontSize=8.7,
            leading=11.0,
            textColor=ACCENT,
        ),
        "entry_date": ParagraphStyle(
            "EntryDate",
            parent=base["Normal"],
            fontName=bold,
            fontSize=8.3,
            leading=11.2,
            textColor=MUTED,
            alignment=TA_RIGHT,
        ),
        "bullet": ParagraphStyle(
            "ResumeBullet",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.65,
            leading=11.6,
            textColor=BODY,
        ),
        "meta_line": ParagraphStyle(
            "MetaLine",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.5,
            leading=11.4,
            textColor=BODY,
            spaceAfter=2,
        ),
    }


def section_heading(title: str, styles: dict):
    return [
        Paragraph(title, styles["section"]),
        HRFlowable(
            width="100%",
            thickness=1.0,
            color=ACCENT,
            spaceBefore=0,
            spaceAfter=4,
        ),
    ]


def bullet_list(items: list[str], styles: dict, fonts: dict, compact: bool = False):
    return ListFlowable(
        [ListItem(Paragraph(item, styles["bullet"]), leftIndent=9) for item in items],
        bulletType="bullet",
        start="\u2022",
        bulletFontName=fonts["bold"],
        bulletFontSize=8.5,
        bulletColor=ACCENT,
        leftIndent=10,
        bulletOffsetY=-0.5,
        spaceBefore=1 if compact else 2,
        spaceAfter=2 if compact else 4,
    )


def build_entry_header(title: str, subtitle: str, date_label: str, styles: dict):
    header_text = title if not subtitle else f'{title} &nbsp;<font color="#0078D4">— {subtitle}</font>'
    tbl = Table(
        [[Paragraph(header_text, styles["entry_title"]), Paragraph(date_label, styles["entry_date"])]],
        colWidths=[5.45 * inch, 1.95 * inch],
    )
    tbl.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
            ]
        )
    )
    return tbl


def add_page_chrome(fonts: dict):
    def _draw(canvas, doc):
        canvas.saveState()
        page_num = canvas.getPageNumber()
        # Clean top azure accent bar on every page
        canvas.setFillColor(NAVY)
        canvas.rect(0, LETTER[1] - 0.08 * inch, LETTER[0], 0.08 * inch, fill=1, stroke=0)
        canvas.setFillColor(ACCENT)
        canvas.rect(0, LETTER[1] - 0.08 * inch, 2.4 * inch, 0.08 * inch, fill=1, stroke=0)

        # Clean bottom footer bar
        canvas.setStrokeColor(BORDER)
        canvas.setLineWidth(0.5)
        canvas.line(0.55 * inch, 0.38 * inch, LETTER[0] - 0.55 * inch, 0.38 * inch)
        canvas.setFont(fonts["regular"], 7.6)
        canvas.setFillColor(MUTED)
        canvas.drawString(
            0.55 * inch,
            0.23 * inch,
            "Shubhankar Thapliyal · Microsoft Certified Forward Deployed Engineer & Technical Lead · github.com/Shubhankart101",
        )
        canvas.drawRightString(LETTER[0] - 0.55 * inch, 0.23 * inch, f"Page {page_num} of 2")
        canvas.restoreState()

    return _draw


def build_header_block(styles: dict):
    contact_html = (
        'New Delhi, India &nbsp;|&nbsp; +91-9760624933 &nbsp;|&nbsp; '
        '<a href="mailto:shubhankar.thapliyal@gmail.com" color="#0078D4"><u>shubhankar.thapliyal@gmail.com</u></a><br/>'
        '<a href="https://github.com/Shubhankart101" color="#0078D4"><u>github.com/Shubhankart101</u></a> &nbsp;|&nbsp; '
        '<a href="https://www.linkedin.com/in/shubhankarthapliyal" color="#0078D4"><u>linkedin.com/in/shubhankarthapliyal</u></a> &nbsp;|&nbsp; '
        '<a href="https://mango-grass-0add8fa00.8.azurestaticapps.net/" color="#0078D4"><u>Live 3D &amp; Classic Portfolio</u></a>'
    )
    left_col = [
        Paragraph("Shubhankar Thapliyal", styles["name"]),
        Paragraph(
            "MICROSOFT CERTIFIED FORWARD DEPLOYED ENGINEER &nbsp;|&nbsp; TECHNICAL LEAD &nbsp;|&nbsp; AZURE DEVOPS",
            styles["role"],
        ),
        Paragraph(
            "Wipro Pioneer Cohort: Microsoft Certified FDE · Microsoft Certified Trainer (5 yrs) · GH-300: GitHub Copilot",
            styles["tagline"],
        ),
        Paragraph(contact_html, styles["contact"]),
    ]

    if PHOTO_PATH.is_file():
        img = Image(str(PHOTO_PATH), width=0.86 * inch, height=1.0 * inch, kind="proportional")
        row = [[left_col, img]]
        col_widths = [6.36 * inch, 1.04 * inch]
    else:
        row = [[left_col]]
        col_widths = [7.4 * inch]

    header_tbl = Table(row, colWidths=col_widths)
    header_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), PANEL),
                ("LINEABOVE", (0, 0), (-1, 0), 1.6, ACCENT),
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (-1, 0), (-1, 0), "RIGHT"),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    return header_tbl


def build_kpi_strip(styles: dict):
    metrics = [
        ("8+ Years", "Azure, AWS & DevOps Delivery"),
        ("First Cohort", "Microsoft Certified FDE @ Wipro"),
        ("35% / 25%", "Faster IaC Deploys / L3 MTTR"),
        ("60% Faster", "GenAI Ansible & Copilot Workflows"),
    ]
    cells = [[Paragraph(val, styles["kpi_val"]), Paragraph(lbl, styles["kpi_lbl"])] for val, lbl in metrics]
    tbl = Table([cells], colWidths=[1.85 * inch] * 4)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), TINT_BLUE),
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return tbl


def build_skills_matrix(styles: dict):
    rows = [
        ("Cloud & Forward Deployed", "Microsoft Azure (AKS, App Services, Key Vault, Data Factory), AWS, Hybrid Cloud, Linux, Hyper-V, VMware, Customer Production Architecture"),
        ("IaC & Configuration", "Terraform (Modular Lifecycle & State Drift Governance), Ansible (Enterprise Shared Roles & Playbooks), Helm, ARM Templates, CloudFormation"),
        ("CI/CD & AI Engineering", "Azure DevOps (YAML/Classic, Agent Pools), GitHub Actions, GitHub Copilot (GH-300), GitLab CI/CD, Jenkins, LangGraph, RAG Evals, FastMCP"),
        ("Observability & SRE Ops", "Grafana, Prometheus, Datadog, Azure Monitor, Application Insights, AWS CloudWatch, ITIL Change/Incident Mgmt, L3 Escalation & RCA"),
        ("Languages & Data Stores", "Python (Django, FastAPI), C# (.NET 8/9), TypeScript, JavaScript (React), PowerShell, Bash/Shell, PostgreSQL, MS SQL Server, MySQL, MongoDB, Airflow"),
    ]
    data = [[Paragraph(cat, styles["skill_cat"]), Paragraph(val, styles["skill_val"])] for cat, val in rows]
    tbl = Table(data, colWidths=[1.68 * inch, 5.72 * inch])
    tbl.setStyle(
        TableStyle(
            [
                ("LINEBELOW", (0, 0), (-1, -2), 0.35, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 2),
                ("RIGHTPADDING", (0, 0), (-1, -1), 2),
                ("TOPPADDING", (0, 0), (-1, -1), 2.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
            ]
        )
    )
    return tbl


def generate_pdf(output_path: Path):
    fonts = register_fonts()
    styles = build_styles(fonts)
    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=LETTER,
        leftMargin=0.55 * inch,
        rightMargin=0.55 * inch,
        topMargin=0.38 * inch,
        bottomMargin=0.45 * inch,
        title="Shubhankar Thapliyal - Resume",
        author="Shubhankar Thapliyal",
        subject="Microsoft Certified Forward Deployed Engineer & Technical Lead Resume",
    )

    story = [
        build_header_block(styles),
        Spacer(1, 5),
        build_kpi_strip(styles),
    ]

    # Executive Summary
    story.extend(section_heading("EXECUTIVE PROFILE", styles))
    story.append(
        Paragraph(
            "<b>Microsoft Certified Forward Deployed Engineer</b> (among <b>Wipro's first FDE pioneer cohort</b>), "
            "Technical Lead, and Azure DevOps specialist with <b>8+ years of experience</b> turning complex enterprise "
            "cloud, Infrastructure as Code, and Agentic AI architectures into dependable production systems across "
            "<b>Microsoft Azure</b> and <b>AWS</b>. Combines customer-facing solution design with deep operational "
            "rigor—delivering <b>35% faster Terraform deployments</b>, <b>25% faster L3 incident resolution</b>, and "
            "<b>60% lower manual scripting effort</b> via GenAI/LangGraph automation—backed by <b>5 years as a "
            "Microsoft Certified Trainer</b> and <b>17 verified credentials</b> including <b>GH-300: GitHub Copilot</b>.",
            styles["body"],
        )
    )

    # Core Technical Skills Matrix
    story.extend(section_heading("CORE TECHNICAL SKILLS", styles))
    story.append(build_skills_matrix(styles))

    # Work Experience
    story.extend(section_heading("WORK EXPERIENCE", styles))

    story.append(
        KeepTogether(
            [
                build_entry_header(
                    "Technical Lead · Microsoft Certified Forward Deployed Engineer",
                    "Wipro",
                    "Aug 2025 – Present",
                    styles,
                ),
                bullet_list(
                    [
                        "Completed the <b>Microsoft Certified Forward Deployed Engineering Program</b> to become one of the first <b>Microsoft Certified Forward Deployed Engineers at Wipro</b>, partnering directly with enterprise stakeholders to ship production Azure, IaC, and Agentic AI architectures.",
                        "Engineered modular <b>Terraform</b> lifecycle governance and enterprise <b>Ansible shared roles</b> across Azure and AWS, accelerating infrastructure provisioning by <b>35%</b> and strengthening compliance repeatability.",
                        "Led architecture of an enterprise <b>GenAI-powered Ansible Generator</b> (Python, LangGraph, Node.js) integrated with <b>GitLab CI/CD</b> quality gates, reducing manual playbook authoring effort by <b>60%</b> and raising deployment accuracy by <b>45%</b>.",
                        "Served as <b>Level 3 escalation lead</b> across mission-critical cloud estates, driving automated diagnostics and on-call RCA runbooks that cut complex incident resolution time by <b>25%</b>.",
                    ],
                    styles,
                    fonts,
                    compact=True,
                ),
            ]
        )
    )

    story.append(
        KeepTogether(
            [
                build_entry_header("DevOps Engineer", "AAPC", "May 2021 – Aug 2025", styles),
                bullet_list(
                    [
                        "Built and governed multi-stage CI/CD pipelines in <b>Azure DevOps and GitHub Actions</b>, increasing release velocity and deployment reliability across healthcare production applications.",
                        "Automated hybrid cloud provisioning with <b>Terraform and Ansible</b> and orchestrated containerized workloads on <b>Docker and Kubernetes (AKS)</b> for high availability.",
                        "Hardened Azure and AWS security posture, network topology, and right-sized compute/storage spend across production and staging environments.",
                        "Developed <b>PowerShell and Bash</b> automation tooling and proactive monitoring/load-balancing strategies across Linux, databases, and virtualization platforms.",
                    ],
                    styles,
                    fonts,
                    compact=True,
                ),
            ]
        )
    )

    story.append(
        KeepTogether(
            [
                build_entry_header("Engineer", "Mindtree Limited", "Apr 2018 – May 2021", styles),
                bullet_list(
                    [
                        "Executed <b>ITIL</b> incident, change, and problem management across enterprise Azure and AWS production estates while upholding strict availability SLAs.",
                        "Delivered <b>24x7 Microsoft VSO / Azure DevOps Engineering Operations</b> and supported Aberdeen Standard Investments (ASI Data Bridge, Data Lab, FMC) across <b>24+ applications</b>.",
                        "Automated operational runbooks using <b>Python and Shell</b> and managed structured/NoSQL data integration workflows across <b>MS SQL Server and MongoDB</b>.",
                    ],
                    styles,
                    fonts,
                    compact=True,
                ),
            ]
        )
    )

    # Clean intentional transition to Page 2
    story.append(PageBreak())

    # Page 2: Enterprise Case Studies & Selected Open-Source Systems
    story.extend(section_heading("ENTERPRISE DELIVERY & FORWARD DEPLOYED PROJECTS", styles))

    projects = [
        (
            "Ansible Playbook Generator | U.S. Bank",
            "18 Months · GenAI & IaC",
            [
                "Led architecture of an autonomous GenAI-powered Ansible Playbook Generator using <b>Python, LangGraph, Node.js, and Generative AI</b> integrated with <b>GitLab CI/CD</b> quality gates, managing role dependencies, validations, and compliance checks.",
                "Reduced manual scripting effort by <b>60%</b>, improved deployment accuracy by <b>45%</b>, and accelerated delivery cycles by <b>35%</b> through self-service enterprise templates.",
            ],
        ),
        (
            "Enterprise Ansible Automation Standardization | U.S. Bank",
            "20 Months · Platform",
            [
                "Designed and governed a centralized <b>Ansible shared-role repository</b> for multi-team provisioning, patching, configuration, and release workflows backed by automated GitLab CI pipelines—cutting manual ops effort by <b>40%</b>.",
            ],
        ),
        (
            "Financial Data Transmission Framework | Enterprise BFSI",
            "24 Months · Data & Cloud",
            [
                "Architected a scalable cloud-native data movement platform with <b>Apache Airflow</b> and <b>Azure Data Factory</b>, automating secure financial ingestion, transformation, dependency scheduling, and proactive telemetry.",
            ],
        ),
        (
            "ASI Central Services Platform (Data Bridge / Data Lab / FMC) | Aberdeen Standard Investments",
            "23 Months · Azure Ops",
            [
                "Operated Azure services, <b>MS SQL Server</b> estates, and Azure DevOps delivery pipelines; conducted architecture health assessments across <b>24+ production applications</b> to proactively mitigate operational risk.",
            ],
        ),
        (
            "MS VSO 24x7 Engineering Operations | Microsoft",
            "10 Months · Live-Site SRE",
            [
                "Delivered <b>24x7 operational support</b> for Azure DevOps Services (VSTS/VSO), leading high-severity incident bridge calls, root cause analysis (RCA), problem management, and stakeholder communications.",
            ],
        ),
        (
            'Forward Deployed AI, MCP & Cloud Blueprints (<a href="https://github.com/Shubhankart101" color="#0078D4"><u>github.com/Shubhankart101</u></a>)',
            "Public Engineering",
            [
                '<a href="https://github.com/Shubhankart101/msfde-uc004-healthcare-lab" color="#0078D4"><u>msfde-uc004-healthcare-lab</u></a> &amp; <a href="https://github.com/Shubhankart101/msfde-uc007-fs-lab" color="#0078D4"><u>msfde-uc007-fs-lab</u></a> (Microsoft FDE Healthcare &amp; Financial Services architectures); '
                '<a href="https://github.com/Shubhankart101/production-rag-qa" color="#0078D4"><u>production-rag-qa</u></a> &amp; <a href="https://github.com/Shubhankart101/DiscoverAndUseLocalMCP" color="#0078D4"><u>DiscoverAndUseLocalMCP</u></a> (LangGraph RAG evals &amp; MCP); '
                '<a href="https://github.com/Shubhankart101/DevTrack" color="#0078D4"><u>DevTrack</u></a> (Django + Terraform Azure), <a href="https://github.com/Shubhankart101/SubLedger" color="#0078D4"><u>SubLedger</u></a> (FastAPI), and <a href="https://github.com/Shubhankart101/WEB_API_L3" color="#0078D4"><u>WEB_API_L1–L3</u></a> (.NET 8/9).',
            ],
        ),
    ]

    for proj_title, proj_dur, proj_bullets in projects:
        story.append(
            KeepTogether(
                [
                    build_entry_header(proj_title, "", proj_dur, styles),
                    bullet_list(proj_bullets, styles, fonts, compact=True),
                ]
            )
        )

    # Certifications & Credentials
    story.extend(section_heading("CERTIFICATIONS & CREDENTIALS (17 VERIFIED)", styles))
    story.append(
        bullet_list(
            [
                "<b>Flagship Program (Wipro Pioneer Cohort):</b> <b>Microsoft Certified Forward Deployed Engineer</b> — Completed the Microsoft Certified Forward Deployed Engineering Program (among the first cohort at Wipro).",
                "<b>Microsoft Role-Based Expert &amp; Architect (Valid through 2028):</b> DevOps Engineer Expert · Azure Solutions Architect Expert · Agentic AI Business Solutions Architect.",
                "<b>Microsoft Role-Based Associate (Valid through 2028):</b> Azure Administrator Associate · Azure AI Apps &amp; Agents Developer Associate · Machine Learning Operations (MLOps) Engineer Associate.",
                "<b>AI Engineering &amp; Infrastructure Credentials:</b> <b>Microsoft Certified: GitHub Copilot (GH-300)</b> <i>(Valid Aug 2028)</i> · <b>HashiCorp Certified: Terraform Associate (003)</b> <i>(Valid through 2028)</i>.",
                "<b>Microsoft Certified Fundamentals (5) &amp; Core (3):</b> Azure (AZ-900) · Data (DP-900) · AI (AI-900) · Power Platform (PL-900) · SCI (SC-900) · Python For Everybody · GSM &amp; Telecommunications.",
            ],
            styles,
            fonts,
            compact=True,
        )
    )

    # Training, Enablement & Open Source
    story.extend(section_heading("ENABLEMENT, TRAINING & DOMAIN LEADERSHIP", styles))
    story.append(
        bullet_list(
            [
                "<b>Microsoft Certified Trainer (5 Years):</b> Delivered enterprise workshops and production incident simulation labs across Azure, DevOps, Terraform, Ansible, Kubernetes, and scripting across <b>BFSI</b>, <b>Healthcare</b>, and <b>Technology</b>.",
                "<b>Open-Source Interview &amp; Lab Curricula:</b> Authored 7 comprehensive 150-question + multi-tier code lab repositories covering Terraform, Ansible, Kubernetes/Docker, GitLab CI, Python, PowerShell, and Shell.",
            ],
            styles,
            fonts,
            compact=True,
        )
    )

    # Education & Internship
    story.extend(section_heading("EDUCATION & INTERNSHIP", styles))
    story.append(
        Paragraph(
            "<b>M.A. | Political Science</b> — Indira Gandhi National Open University (IGNOU), Delhi <i>(2025 · 61%)</i> &nbsp;&nbsp;|&nbsp;&nbsp; "
            "<b>B.Tech / B.E. | Electronics</b> — UPES, Dehradun <i>(2017 · Pass)</i>",
            styles["meta_line"],
        )
    )
    story.append(
        Paragraph(
            "<b>GSM &amp; Communication Intern</b> — Airtel <i>(3 Months · Vikaspuri MSC New Delhi &amp; UP East Lucknow)</i>: 3G UMTS FDD radio KPI analysis &amp; IDS classifier evaluation.",
            styles["meta_line"],
        )
    )
    story.append(
        Paragraph(
            "<b>Class XII &amp; X (CBSE, English):</b> 82% &nbsp;|&nbsp; <b>Languages:</b> English, Hindi &nbsp;|&nbsp; <b>Interests:</b> Technical Blogging, Horology, Motorcycle Restoration",
            styles["meta_line"],
        )
    )

    doc.build(story, onFirstPage=add_page_chrome(fonts), onLaterPages=add_page_chrome(fonts))


def main():
    generate_pdf(PRIMARY_PDF)
    FRONTEND_PUBLIC_PDF.write_bytes(PRIMARY_PDF.read_bytes())
    print(f"Generated {PRIMARY_PDF} ({PRIMARY_PDF.stat().st_size} bytes) and synced {FRONTEND_PUBLIC_PDF}.")


if __name__ == "__main__":
    main()
