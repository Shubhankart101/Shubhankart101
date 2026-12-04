"""Generate an ATS-optimized, modern vector PDF resume from structured profile data."""

from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Image,
    KeepTogether,
    ListFlowable,
    ListItem,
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

NAVY = colors.HexColor("#0F2744")
ACCENT = colors.HexColor("#1D4ED8")
SLATE = colors.HexColor("#334155")
MUTED = colors.HexColor("#64748B")
BORDER = colors.HexColor("#CBD5E1")
PANEL = colors.HexColor("#F8FAFC")


def build_styles():
    base = getSampleStyleSheet()
    return {
        "name": ParagraphStyle(
            "ResumeName",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=21,
            leading=24,
            textColor=NAVY,
            spaceAfter=2,
        ),
        "role": ParagraphStyle(
            "ResumeRole",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10.5,
            leading=13,
            textColor=ACCENT,
            spaceAfter=3,
        ),
        "tagline": ParagraphStyle(
            "ResumeTagline",
            parent=base["Normal"],
            fontName="Helvetica-Oblique",
            fontSize=8.8,
            leading=11.5,
            textColor=SLATE,
            spaceAfter=5,
        ),
        "contact": ParagraphStyle(
            "ResumeContact",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.7,
            leading=12,
            textColor=SLATE,
        ),
        "section": ParagraphStyle(
            "ResumeSection",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10.5,
            leading=13,
            textColor=NAVY,
            spaceBefore=8,
            spaceAfter=2,
        ),
        "body": ParagraphStyle(
            "ResumeBody",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=9,
            leading=12.6,
            textColor=SLATE,
            spaceAfter=3,
        ),
        "skill": ParagraphStyle(
            "ResumeSkill",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.8,
            leading=12.2,
            textColor=SLATE,
            spaceAfter=2,
        ),
        "entry_title": ParagraphStyle(
            "EntryTitle",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.6,
            leading=12,
            textColor=NAVY,
        ),
        "entry_org": ParagraphStyle(
            "EntryOrg",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8.9,
            leading=11.5,
            textColor=ACCENT,
        ),
        "entry_date": ParagraphStyle(
            "EntryDate",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.6,
            leading=11.5,
            textColor=MUTED,
            alignment=TA_RIGHT,
        ),
        "bullet": ParagraphStyle(
            "ResumeBullet",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.75,
            leading=12.0,
            textColor=SLATE,
        ),
        "meta_line": ParagraphStyle(
            "MetaLine",
            parent=base["Normal"],
            fontName="Helvetica",
            fontSize=8.6,
            leading=11.8,
            textColor=SLATE,
            spaceAfter=2,
        ),
    }


def section_heading(title: str, styles: dict):
    return [
        Paragraph(title, styles["section"]),
        HRFlowable(
            width="100%",
            thickness=0.9,
            color=ACCENT,
            spaceBefore=0,
            spaceAfter=5,
        ),
    ]


def bullet_list(items: list[str], styles: dict):
    return ListFlowable(
        [ListItem(Paragraph(item, styles["bullet"]), leftIndent=10) for item in items],
        bulletType="bullet",
        start="\u2022",
        bulletFontName="Helvetica-Bold",
        bulletFontSize=8.5,
        bulletColor=ACCENT,
        leftIndent=11,
        bulletOffsetY=-0.5,
        spaceBefore=2,
        spaceAfter=4,
    )


def build_entry_header(title: str, subtitle: str, date_label: str, styles: dict):
    left_parts = [Paragraph(title, styles["entry_title"])]
    if subtitle:
        left_parts.append(Paragraph(subtitle, styles["entry_org"]))
    tbl = Table(
        [[left_parts, Paragraph(date_label, styles["entry_date"])]],
        colWidths=[5.45 * inch, 1.85 * inch],
    )
    tbl.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
            ]
        )
    )
    return tbl


def add_page_chrome(canvas, doc):
    canvas.saveState()
    page_num = canvas.getPageNumber()
    canvas.setStrokeColor(BORDER)
    canvas.setLineWidth(0.5)
    canvas.line(0.6 * inch, 0.42 * inch, LETTER[0] - 0.6 * inch, 0.42 * inch)
    canvas.setFont("Helvetica", 7.8)
    canvas.setFillColor(MUTED)
    canvas.drawString(
        0.6 * inch,
        0.27 * inch,
        "Shubhankar Thapliyal · Technical Lead & Azure DevOps Engineer · https://github.com/Shubhankart101",
    )
    canvas.drawRightString(LETTER[0] - 0.6 * inch, 0.27 * inch, f"Page {page_num}")
    canvas.restoreState()


def build_header_block(styles: dict):
    contact_html = (
        'New Delhi, India &nbsp;|&nbsp; +91-9760624933 &nbsp;|&nbsp; '
        '<a href="mailto:shubhankar.thapliyal@gmail.com" color="#1D4ED8"><u>shubhankar.thapliyal@gmail.com</u></a><br/>'
        '<b>8+ Years Experience</b> &nbsp;|&nbsp; '
        '<a href="https://github.com/Shubhankart101" color="#1D4ED8"><u>github.com/Shubhankart101</u></a> &nbsp;|&nbsp; '
        '<a href="https://www.linkedin.com/in/shubhankarthapliyal" color="#1D4ED8"><u>linkedin.com/in/shubhankarthapliyal</u></a> &nbsp;|&nbsp; '
        '<a href="https://shubhankart101.github.io/Shubhankart101/" color="#1D4ED8"><u>Portfolio</u></a>'
    )
    left_col = [
        Paragraph("Shubhankar Thapliyal", styles["name"]),
        Paragraph(
            "TECHNICAL LEAD &amp; AZURE DEVOPS ENGINEER",
            styles["role"],
        ),
        Paragraph(
            "Microsoft Certified Trainer (5 yrs) · Building toward Microsoft Forward Deployment Engineering",
            styles["tagline"],
        ),
        Paragraph(contact_html, styles["contact"]),
    ]

    if PHOTO_PATH.is_file():
        img = Image(str(PHOTO_PATH), width=0.92 * inch, height=1.08 * inch, kind="proportional")
        row = [[left_col, img]]
        col_widths = [6.22 * inch, 1.08 * inch]
    else:
        row = [[left_col]]
        col_widths = [7.3 * inch]

    header_tbl = Table(row, colWidths=col_widths)
    header_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), PANEL),
                ("BOX", (0, 0), (-1, -1), 0.75, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ALIGN", (-1, 0), (-1, 0), "RIGHT"),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    return header_tbl


def generate_pdf(output_path: Path):
    styles = build_styles()
    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=LETTER,
        leftMargin=0.6 * inch,
        rightMargin=0.6 * inch,
        topMargin=0.48 * inch,
        bottomMargin=0.52 * inch,
        title="Shubhankar Thapliyal - Resume",
        author="Shubhankar Thapliyal",
        subject="Technical Lead | Azure DevOps & Cloud Automation Engineer Resume",
    )

    story = [build_header_block(styles), Spacer(1, 4)]

    # Profile Summary
    story.extend(section_heading("PROFILE SUMMARY", styles))
    story.append(
        Paragraph(
            "DevOps Engineer and Technical Lead with <b>8+ years of experience</b> designing, automating, and operating "
            "cloud-agnostic infrastructure and CI/CD delivery platforms across <b>Microsoft Azure</b> and <b>AWS</b>. "
            "Skilled in building pipelines (<b>Azure DevOps, GitHub Actions, GitLab CI/CD, Jenkins</b>), automating "
            "provisioning and configuration management (<b>Terraform, Ansible, Docker, Kubernetes</b>), implementing "
            "observability (<b>Azure Monitor, Application Insights, AWS CloudWatch, Grafana, Datadog</b>), and scripting "
            "with <b>Python, Bash, and PowerShell</b>. Proven collaborator driving governance, security, and operational "
            "excellence—delivering <b>35% faster deployments</b>, <b>25% faster L3 incident resolution</b>, and <b>60% lower "
            "manual scripting effort</b> via <b>GenAI / LangGraph</b> automation—backed by <b>5 years as a Microsoft "
            "Certified Trainer</b> across BFSI, Healthcare, and Enterprise platforms.",
            styles["body"],
        )
    )

    # Core Skills
    story.extend(section_heading("KEY TECHNICAL SKILLS", styles))
    skill_lines = [
        "<b>Cloud &amp; Platforms:</b> Microsoft Azure, Amazon Web Services (AWS), Hybrid Cloud, Linux, Hyper-V, VMware, Cloud Security &amp; Governance",
        "<b>CI/CD &amp; Source Control:</b> Azure DevOps (YAML &amp; Classic Pipelines, Repos, Agent Pools), GitHub, GitHub Actions, GitLab CI/CD, Jenkins, Cobertura",
        "<b>IaC &amp; Configuration:</b> Terraform (Modular Lifecycle &amp; State Governance), Ansible (Enterprise Shared Roles &amp; Playbooks), ARM Templates, CloudFormation",
        "<b>Containers &amp; Observability:</b> Docker, Kubernetes (AKS), Azure Monitor, Application Insights, AWS CloudWatch, Grafana, Datadog, Load Balancing",
        "<b>Languages &amp; Agentic AI:</b> Python, LangGraph, GenAI / MCP, Bash, PowerShell, Shell, Django, FastAPI, C# / .NET, Node.js",
        "<b>Data &amp; Service Management:</b> MySQL, Microsoft SQL Server, MongoDB, Apache Airflow, Azure Data Factory, ITIL Incident &amp; Change Management",
    ]
    for line in skill_lines:
        story.append(Paragraph(line, styles["skill"]))

    # Work Experience
    story.extend(section_heading("WORK EXPERIENCE", styles))

    story.append(
        KeepTogether(
            [
                build_entry_header("Technical Lead", "Wipro", "Aug 2025 – Present", styles),
                bullet_list(
                    [
                        "Designed and engineered enterprise-grade <b>Ansible shared roles</b> to standardize configuration management across <b>AWS and Azure</b> cloud environments, ensuring consistency and scalability.",
                        "Managed end-to-end infrastructure lifecycle using <b>Terraform</b>, accelerating deployment speed by <b>35%</b> through modular Infrastructure as Code practices.",
                        "Implemented and optimized <b>GitLab CI/CD pipelines</b> to automate continuous testing and deployment of automation assets across hybrid cloud infrastructures, enhancing release cadence.",
                        "Maintained and enhanced a <b>GenAI-powered Ansible Generator</b> platform utilized enterprise-wide to automate creation of Ansible playbooks and roles while enforcing organizational compliance standards.",
                        "Served as <b>Level 3 escalation point</b> for complex production issues, delivering expert troubleshooting and on-call support that reduced incident resolution time by <b>25%</b>.",
                    ],
                    styles,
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
                        "Designed and implemented robust <b>CI/CD pipelines</b> using <b>Azure DevOps and GitHub</b>, significantly improving software release efficiency and deployment velocity.",
                        "Automated infrastructure provisioning with <b>Terraform</b> and managed configurations via <b>Ansible</b> across <b>Azure and AWS</b> environments.",
                        "Deployed <b>Docker</b> containerization and orchestrated <b>Kubernetes</b> clusters to enable scalable, resilient, and automated application delivery.",
                        "Built secure, cost-effective, high-performance cloud environments leveraging Microsoft Azure and AWS services to optimize resource utilization.",
                        "Developed <b>Bash and PowerShell</b> automation scripts to reduce manual interventions and streamline software delivery workflows.",
                        "Administered <b>Linux</b> systems, virtualization platforms, databases, and cloud infrastructure to ensure peak performance, reliability, and stability.",
                        "Implemented proactive monitoring, load balancing, and performance tuning strategies alongside cross-functional SDLC automation to boost release cadence.",
                    ],
                    styles,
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
                        "Implemented <b>ITIL</b> best practices for incident, change, and service management, ensuring reliable operations across <b>Azure and AWS</b> environments.",
                        "Enhanced <b>Azure DevOps Engineering Operations</b> by supporting ASI Azure projects including <b>Data Bridge</b>, <b>Data Lab</b>, and <b>FMC</b> environments.",
                        "Developed and maintained automation scripts in <b>Python and Shell</b> to streamline operational workflows and boost engineering efficiency.",
                        "Managed data integration and handling across <b>SQL and MongoDB</b>, improving data accuracy, governance, and accessibility.",
                        "Analyzed system performance and processes, identifying improvement opportunities and partnering across teams to implement effective solutions.",
                    ],
                    styles,
                ),
            ]
        )
    )

    # Training & Leadership Note
    story.append(
        KeepTogether(
            [
                *section_heading("TRAINING, ENABLEMENT &amp; DOMAIN EXPOSURE", styles),
                bullet_list(
                    [
                        "<b>Microsoft Certified Trainer (5 Years):</b> Designed and delivered hands-on technical labs and troubleshooting workshops across Azure, Azure DevOps, Terraform, Ansible, CI/CD, containers, and scripting for multi-tier engineering cohorts.",
                        "<b>Regulated &amp; Enterprise Domains:</b> BFSI (U.S. Bank, Aberdeen Standard Investments), Healthcare (AAPC), and Developer Platforms (Microsoft VSO Engineering Operations).",
                    ],
                    styles,
                ),
            ]
        )
    )

    # Projects
    story.extend(section_heading("SELECTED PROJECTS", styles))

    projects = [
        (
            "Ansible Playbook Generator | U.S. Bank",
            "18 Months",
            [
                "Led development of an AI-powered Ansible Playbook Generator using <b>Python, LangGraph, Node.js, and Generative AI</b> to automate provisioning and configuration management.",
                "Designed a dynamic engine translating system requirements into optimized, reusable Ansible playbooks while managing role dependencies, validations, and error handling autonomously.",
                "Integrated with <b>GitLab CI/CD</b> pipelines and enterprise security protocols for automated testing, version control, and compliance governance.",
                "<b>Reduced manual scripting effort by 60%</b>, <b>enhanced deployment accuracy by 45%</b>, and <b>accelerated delivery cycles by 35%</b> through self-service templates and intelligent recommendations.",
            ],
        ),
        (
            "Ansible Automation Team | U.S. Bank",
            "20 Months",
            [
                "Led enterprise automation initiatives to standardize infrastructure provisioning, patching, configuration management, and application deployment across teams.",
                "Designed a centralized <b>Ansible shared-role repository</b> integrated into <b>GitLab CI/CD</b>, <b>reducing manual effort by 40%</b> and <b>accelerating deployment speed by 35%</b>.",
            ],
        ),
        (
            "Novel Approaches for Data Transmission in Financial Institutions",
            "24 Months",
            [
                "Designed a scalable cloud-native financial data transmission framework using <b>Apache Airflow</b> and <b>Azure Data Factory</b> for secure ingestion, transformation, validation, scheduling, and monitoring.",
            ],
        ),
        (
            "ASI-CSP Azure T&amp;M / Data Bridge / Azure Data Lab Support FMC | Aberdeen Standard Investments",
            "23 Months",
            [
                "Provided cloud operations and platform support for the Central Services Platform using Azure services, <b>Microsoft SQL Server</b>, and <b>Azure DevOps</b>; conducted health assessments across <b>24+ applications</b> to reduce operational risks.",
            ],
        ),
        (
            "MS VSO Engineering Operations | Microsoft",
            "10 Months",
            [
                "Delivered <b>24x7 operational support</b> for Azure DevOps Services (VSTS/VSO), leading critical incident bridge calls, root cause analysis (RCA), problem management, stakeholder communications, and post-incident reviews.",
            ],
        ),
        (
            "CI/CD Pipelines (Azure DevOps, Jenkins &amp; Docker) | Java, Python &amp; PHP Applications",
            "3 Months Combined",
            [
                "Implemented Azure DevOps YAML &amp; Classic release workflows using Azure Repos, App Services deployment slots, and hosted/self-hosted agent pools (Java &amp; Python, 2 Months); automated PHP CI/CD via Jenkins, GitHub webhooks, Cobertura coverage, and Docker containers (1 Month).",
            ],
        ),
        (
            'Open-Source Engineering &amp; Agentic AI Work | <a href="https://github.com/Shubhankart101" color="#1D4ED8"><u>github.com/Shubhankart101</u></a>',
            "Public GitHub",
            [
                'Authored public repositories including <a href="https://github.com/Shubhankart101/production-rag-qa" color="#1D4ED8"><u>production-rag-qa</u></a> (LangGraph RAG &amp; evals), <a href="https://github.com/Shubhankart101/DiscoverAndUseLocalMCP" color="#1D4ED8"><u>DiscoverAndUseLocalMCP</u></a> (MCP server/client), <a href="https://github.com/Shubhankart101/DevTrack" color="#1D4ED8"><u>DevTrack</u></a> (Django + Terraform Azure), <a href="https://github.com/Shubhankart101/WEB_API_L3" color="#1D4ED8"><u>WEB_API_L1–L3</u></a> (.NET C#), and tiered DevOps 150-question interview prep tracks.',
            ],
        ),
    ]

    for proj_title, proj_dur, proj_bullets in projects:
        story.append(
            KeepTogether(
                [
                    build_entry_header(proj_title, "", proj_dur, styles),
                    bullet_list(proj_bullets, styles),
                ]
            )
        )

    # Certifications
    story.append(
        KeepTogether(
            [
                *section_heading("CERTIFICATIONS", styles),
                bullet_list(
                    [
                        "<b>Microsoft Role-Based Expert &amp; Architect (Valid through 2028):</b> DevOps Engineer Expert · Azure Solutions Architect Expert · Agentic AI Business Solutions Architect · Azure Administrator Associate · Azure AI Apps &amp; Agents Developer Associate · Machine Learning Operations Engineer Associate",
                        "<b>Cloud, DevOps &amp; Copilot:</b> GitHub Copilot <i>(Valid Aug 2028)</i> · HashiCorp Certified: Terraform Associate (003) <i>(Valid through 2028)</i>",
                        "<b>Microsoft Certified Fundamentals:</b> Azure Fundamentals · Azure Data Fundamentals · Azure AI Fundamentals · Power Platform Fundamentals · Security, Compliance, and Identity Fundamentals",
                        "<b>Foundational Certifications:</b> Python For Everybody · GSM and Telecommunications · GSM and Communications",
                    ],
                    styles,
                ),
            ]
        )
    )

    # Internship & Education
    story.append(
        KeepTogether(
            [
                *section_heading("INTERNSHIP &amp; EDUCATION", styles),
                build_entry_header("GSM and Communication Intern", "Airtel", "3 Months", styles),
                bullet_list(
                    [
                        "Monitored 3G UMTS FDD network KPIs (Throughput, BBH, NBH, Ec/Io Ratio, RSCP, RSSI), evaluated data-mining classifiers on an Intrusion Detection System dataset, and completed field training at Airtel MSC (Vikaspuri, New Delhi) &amp; UP East (Lucknow).",
                    ],
                    styles,
                ),
                Paragraph(
                    "<b>M.A. | Political Science</b> — Indira Gandhi National Open University (IGNOU), Delhi &nbsp;<i>(2025 · Marks: 61%)</i>",
                    styles["meta_line"],
                ),
                Paragraph(
                    "<b>B.Tech / B.E. | Electronics</b> — University of Petroleum and Energy Studies (UPES), Dehradun &nbsp;<i>(2017 · Pass)</i>",
                    styles["meta_line"],
                ),
                Paragraph(
                    "<b>12th Grade (CBSE, English)</b> — 2013 <i>(Marks: 82%)</i> &nbsp;&nbsp;|&nbsp;&nbsp; <b>10th Grade (CBSE, English)</b> — 2011 <i>(Marks: 82%)</i>",
                    styles["meta_line"],
                ),
            ]
        )
    )

    # Additional Info
    story.append(
        KeepTogether(
            [
                *section_heading("ADDITIONAL INFORMATION &amp; LINKS", styles),
                Paragraph(
                    "<b>Achievements &amp; Blogging:</b> Authored technical blogs, hands-on IaC/CI-CD tutorials, and 150-question DevOps readiness guides.",
                    styles["meta_line"],
                ),
                Paragraph(
                    "<b>Languages:</b> English, Hindi &nbsp;&nbsp;|&nbsp;&nbsp; <b>Interests:</b> Reading Technical Books, Horology, Motorcycle Restoration",
                    styles["meta_line"],
                ),
                Paragraph(
                    '<b>Links:</b> <a href="https://github.com/Shubhankart101" color="#1D4ED8"><u>github.com/Shubhankart101</u></a> &nbsp;|&nbsp; '
                    '<a href="https://www.linkedin.com/in/shubhankarthapliyal" color="#1D4ED8"><u>linkedin.com/in/shubhankarthapliyal</u></a> &nbsp;|&nbsp; '
                    '<a href="https://shubhankart101.github.io/Shubhankart101/" color="#1D4ED8"><u>shubhankart101.github.io/Shubhankart101</u></a>',
                    styles["meta_line"],
                ),
            ]
        )
    )

    doc.build(story, onFirstPage=add_page_chrome, onLaterPages=add_page_chrome)


def main():
    generate_pdf(PRIMARY_PDF)
    FRONTEND_PUBLIC_PDF.write_bytes(PRIMARY_PDF.read_bytes())
    print(f"Generated {PRIMARY_PDF} ({PRIMARY_PDF.stat().st_size} bytes) and synced {FRONTEND_PUBLIC_PDF}.")


if __name__ == "__main__":
    main()
