"""Generate an ATS-optimized, 2-page executive vector PDF resume and sync to frontend public assets."""

import json
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    HRFlowable,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

ROOT = Path(__file__).resolve().parent.parent
PRIMARY_PDF = ROOT / "RESUME.pdf"
FRONTEND_PUBLIC_PDF = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME.pdf"
PROFILE_JSON_PATH = ROOT / "portfolio-website" / "frontend" / "public" / "profile.json"


def load_resume_metrics() -> dict:
    """Load synced career/GitHub metrics from profile.json with safe defaults."""
    defaults = {
        "years_experience": 8,
        "credentials_count": 17,
        "public_repositories": 55,
        "source_repositories": 42,
        "contributions_last_year": 460,
    }
    if PROFILE_JSON_PATH.is_file():
        try:
            data = json.loads(PROFILE_JSON_PATH.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                return {**defaults, **data}
        except (OSError, json.JSONDecodeError):
            pass
    return defaults

NAVY = colors.HexColor("#0B1F3A")
ACCENT = colors.HexColor("#0078D4")
TEAL = colors.HexColor("#0F766E")
SLATE = colors.HexColor("#1E293B")
BODY = colors.HexColor("#334155")
MUTED = colors.HexColor("#475569")
BORDER = colors.HexColor("#CBD5E1")
TINT_BLUE = colors.HexColor("#EFF6FF")
TINT_BORDER = colors.HexColor("#BFDBFE")

MARGIN_X = 0.50 * inch
MARGIN_TOP = 0.34 * inch
MARGIN_BOTTOM = 0.44 * inch
CONTENT_WIDTH = LETTER[0] - 2 * MARGIN_X


def register_fonts() -> dict[str, str]:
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


def build_styles(fonts: dict[str, str]) -> dict[str, ParagraphStyle]:
    """Define consistent typographic styles with ATS-friendly font hierarchy."""
    base = getSampleStyleSheet()
    reg, bold, ital = fonts["regular"], fonts["bold"], fonts["italic"]
    return {
        "name": ParagraphStyle(
            "ResumeName",
            parent=base["Normal"],
            fontName=bold,
            fontSize=21.5,
            leading=24.0,
            textColor=NAVY,
            spaceAfter=4.5,
        ),
        "role": ParagraphStyle(
            "ResumeRole",
            parent=base["Normal"],
            fontName=bold,
            fontSize=9.6,
            leading=12.0,
            textColor=ACCENT,
            spaceAfter=1.5,
        ),
        "tagline": ParagraphStyle(
            "ResumeTagline",
            parent=base["Normal"],
            fontName=ital,
            fontSize=8.7,
            leading=11.0,
            textColor=TEAL,
            spaceAfter=3.0,
        ),
        "contact": ParagraphStyle(
            "ResumeContact",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.5,
            leading=11.4,
            textColor=BODY,
            spaceAfter=4.0,
        ),
        "kpi_strip": ParagraphStyle(
            "KpiStrip",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.05,
            leading=10.8,
            textColor=NAVY,
            alignment=TA_CENTER,
            backColor=TINT_BLUE,
            borderWidth=0.6,
            borderColor=TINT_BORDER,
            borderPadding=(4.5, 6, 4.5, 6),
            spaceBefore=2,
            spaceAfter=4,
        ),
        "section": ParagraphStyle(
            "ResumeSection",
            parent=base["Normal"],
            fontName=bold,
            fontSize=10.1,
            leading=12.4,
            textColor=NAVY,
            spaceBefore=7.5,
            spaceAfter=1.5,
        ),
        "body": ParagraphStyle(
            "ResumeBody",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.7,
            leading=12.0,
            textColor=BODY,
            spaceAfter=2.8,
        ),
        "skill_row": ParagraphStyle(
            "ResumeSkillRow",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.5,
            leading=11.5,
            textColor=BODY,
            leftIndent=8,
            firstLineIndent=-8,
            spaceAfter=2.2,
        ),
        "entry_title": ParagraphStyle(
            "EntryTitle",
            parent=base["Normal"],
            fontName=bold,
            fontSize=9.45,
            leading=11.6,
            textColor=NAVY,
            alignment=TA_LEFT,
        ),
        "entry_date": ParagraphStyle(
            "EntryDate",
            parent=base["Normal"],
            fontName=bold,
            fontSize=8.25,
            leading=11.4,
            textColor=MUTED,
            alignment=TA_RIGHT,
        ),
        "bullet": ParagraphStyle(
            "ResumeBullet",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.5,
            leading=11.55,
            textColor=BODY,
            leftIndent=10,
            firstLineIndent=-8,
            spaceAfter=2.0,
        ),
        "meta_line": ParagraphStyle(
            "MetaLine",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.5,
            leading=11.7,
            textColor=BODY,
            spaceAfter=2.5,
        ),
    }


def section_block(title: str, first_flowables: list, styles: dict) -> list:
    """Pair a section header and azure rule with its opening block to eliminate orphaned titles."""
    header = [
        Paragraph(title, styles["section"]),
        HRFlowable(
            width="100%",
            thickness=1.0,
            color=ACCENT,
            spaceBefore=0,
            spaceAfter=3.5,
        ),
    ]
    if not first_flowables:
        return header
    first = first_flowables[0]
    if isinstance(first, KeepTogether):
        first_items = list(first._content)
        return [KeepTogether(header + first_items)] + first_flowables[1:]
    return [KeepTogether(header + [first])] + first_flowables[1:]


def bullet_paragraph(text: str, styles: dict) -> Paragraph:
    """Render a clean single-flow hanging-indent bullet without ListFlowable newline splits."""
    return Paragraph(f'<font color="#0078D4"><b>&#8226;</b></font>&nbsp;&nbsp;{text}', styles["bullet"])


def build_entry_header(title: str, org: str, date_label: str, styles: dict) -> Table:
    """Create a strictly single-row Title-left / Date-right split preserving sequential stream order."""
    left_html = title if not org else f'{title} <font color="#0078D4">&mdash; {org}</font>'
    tbl = Table(
        [[Paragraph(left_html, styles["entry_title"]), Paragraph(date_label, styles["entry_date"])]],
        colWidths=[CONTENT_WIDTH - 1.50 * inch, 1.50 * inch],
    )
    tbl.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 2.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
            ]
        )
    )
    return tbl


def build_entry_block(title: str, org: str, date_label: str, bullets: list[str], styles: dict) -> KeepTogether:
    """Group an entry header with its bullets so roles and projects never split awkwardly."""
    items = [build_entry_header(title, org, date_label, styles)]
    items.extend(bullet_paragraph(text, styles) for text in bullets)
    items.append(Spacer(1, 2.5))
    return KeepTogether(items)


def draw_top_accent(canvas, doc):
    """Draw decorative top vector accent bar before page flowables (contains zero text)."""
    canvas.saveState()
    canvas.setFillColor(NAVY)
    canvas.rect(0, LETTER[1] - 0.075 * inch, LETTER[0], 0.075 * inch, fill=1, stroke=0)
    canvas.setFillColor(ACCENT)
    canvas.rect(0, LETTER[1] - 0.075 * inch, 2.5 * inch, 0.075 * inch, fill=1, stroke=0)
    canvas.restoreState()


def draw_page_footer(fonts: dict[str, str]):
    """Draw subtle footer text AFTER page flowables so PDF stream starts with candidate name."""
    def _draw(canvas, doc):
        canvas.saveState()
        page_num = canvas.getPageNumber()
        canvas.setStrokeColor(BORDER)
        canvas.setLineWidth(0.5)
        canvas.line(MARGIN_X, 0.34 * inch, LETTER[0] - MARGIN_X, 0.34 * inch)
        canvas.setFont(fonts["regular"], 7.5)
        canvas.setFillColor(MUTED)
        canvas.drawString(
            MARGIN_X,
            0.20 * inch,
            "Shubhankar Thapliyal · Microsoft Certified Forward Deployed Engineer & Technical Lead · github.com/Shubhankart101",
        )
        canvas.drawRightString(LETTER[0] - MARGIN_X, 0.20 * inch, f"Page {page_num} of 2")
        canvas.restoreState()

    return _draw


class ResumeDocTemplate(BaseDocTemplate):
    """Track vertical fill ratios per page while enforcing top-to-bottom PDF stream order."""

    def __init__(self, filename: str, fonts: dict[str, str], **kwargs):
        super().__init__(filename, **kwargs)
        frame = Frame(
            MARGIN_X,
            MARGIN_BOTTOM,
            CONTENT_WIDTH,
            LETTER[1] - MARGIN_TOP - MARGIN_BOTTOM,
            leftPadding=0,
            rightPadding=0,
            topPadding=0,
            bottomPadding=0,
            id="single_column",
        )
        self.addPageTemplates(
            [
                PageTemplate(
                    id="ResumePage",
                    frames=[frame],
                    onPage=draw_top_accent,
                    onPageEnd=draw_page_footer(fonts),
                )
            ]
        )
        self.page_fill_ratios: list[float] = []

    def afterPage(self):
        frame = self.frame
        top_y = frame._y2 - frame._topPadding
        usable_h = top_y - frame._y1p
        used = (top_y - frame._y) / usable_h if usable_h else 0.0
        self.page_fill_ratios.append(round(used, 4))


def link_html(url: str, label: str) -> str:
    return f'<a href="{url}" color="#0078D4"><u>{label}</u></a>'


def build_header_flowables(styles: dict, metrics: dict) -> list:
    """Build pure single-column header flowables with zero tables or embedded photo metadata."""
    years = int(metrics.get("years_experience") or 8)
    repos = int(metrics.get("public_repositories") or 55)
    certs = int(metrics.get("credentials_count") or 17)
    contact_line_1 = (
        'New Delhi, India &nbsp;|&nbsp; +91 9760624933 &nbsp;|&nbsp; '
        f'{link_html("mailto:shubhankar.thapliyal@gmail.com", "shubhankar.thapliyal@gmail.com")} '
        f'&nbsp;|&nbsp; <b>{years}+ Years Experience</b>'
    )
    contact_line_2 = (
        f'{link_html("https://www.linkedin.com/in/shubhankarthapliyal", "linkedin.com/in/shubhankarthapliyal")} &nbsp;|&nbsp; '
        f'{link_html("https://github.com/Shubhankart101", f"github.com/Shubhankart101 ({repos} repos)")} &nbsp;|&nbsp; '
        f'{link_html("https://shubhankart101.github.io/Shubhankart101/", "Portfolio")} &nbsp;|&nbsp; '
        f'{link_html("https://mango-grass-0add8fa00.8.azurestaticapps.net/", "3D &amp; Classic Live Site")} &nbsp;|&nbsp; '
        f'{link_html("https://x.com/Shubhankar71721", "x.com/Shubhankar71721")}'
    )
    kpi_text = (
        f"<b>{years}+ Years</b> Cloud &amp; DevOps &nbsp;&middot;&nbsp; "
        f"<b>{certs} Certs</b> (FDE + GH-300) &nbsp;&middot;&nbsp; "
        "<b>35% Faster</b> IaC &nbsp;&middot;&nbsp; "
        "<b>25% Lower</b> L3 MTTR &nbsp;&middot;&nbsp; "
        "<b>60% Less</b> Scripting"
    )
    return [
        Paragraph("Shubhankar Thapliyal", styles["name"]),
        Paragraph(
            "TECHNICAL LEAD &nbsp;|&nbsp; MICROSOFT CERTIFIED FORWARD DEPLOYED ENGINEER &nbsp;|&nbsp; AZURE DEVOPS &amp; AGENTIC AI",
            styles["role"],
        ),
        Paragraph(
            "Wipro Pioneer Cohort: Microsoft Certified Forward Deployed Engineer · Microsoft Certified Trainer (5 Years) · GH-300: GitHub Copilot",
            styles["tagline"],
        ),
        Paragraph(f"{contact_line_1}<br/>{contact_line_2}", styles["contact"]),
        Paragraph(kpi_text, styles["kpi_strip"]),
    ]


def build_story(styles: dict) -> list:
    """Assemble the complete 2-page single-column ATS resume story."""
    metrics = load_resume_metrics()
    years = int(metrics.get("years_experience") or 8)
    certs = int(metrics.get("credentials_count") or 17)
    repos = int(metrics.get("public_repositories") or 55)
    orig = int(metrics.get("source_repositories") or 42)
    story = build_header_flowables(styles, metrics)

    # Page 1: Summary, Competencies, and Professional Experience
    story.extend(
        section_block(
            "PROFESSIONAL SUMMARY",
            [
                Paragraph(
                    "Technical Lead, Azure DevOps specialist, and <b>Microsoft Certified Forward Deployed Engineer</b> "
                    "(graduate of the <b>Microsoft Certified Forward Deployed Engineering Program</b> — among <b>Wipro's pioneer cohort</b>) "
                    f"with <b>{years}+ years of experience</b> architecting, automating, and operating multi-cloud infrastructure, Agentic AI platforms, "
                    "and enterprise CI/CD systems across <b>Microsoft Azure</b> and <b>AWS</b>. Combines embedded customer-facing solution engineering "
                    "with live-site SRE rigor across <b>Terraform, Ansible, Docker, Kubernetes (AKS), GitHub Actions, GitLab CI/CD, LangGraph, and MCP</b>—"
                    "delivering <b>35% faster provisioning</b>, <b>25% faster L3 incident resolution</b>, and <b>60% lower manual scripting effort</b>, "
                    f"backed by <b>5 years as a Microsoft Certified Trainer</b>, <b>{certs} verified credentials</b> (including <b>GH-300: GitHub Copilot</b>), and <b>{repos} public GitHub repos ({orig} original)</b>.",
                    styles["body"],
                )
            ],
            styles,
        )
    )

    skills_rows = [
        ("Cloud Platforms & Forward Deployed", "Microsoft Azure (AKS, App Services, Data Factory, Key Vault, Static Web Apps), AWS, Hybrid Cloud, Linux, Hyper-V, VMware, Customer Production Delivery"),
        ("IaC & Configuration Management", "Terraform (Modular IaC, State & Drift Governance), Ansible (Enterprise Shared Roles & Playbooks), Helm, ARM Templates, AWS CloudFormation"),
        ("CI/CD & AI-Assisted Engineering", "Azure DevOps (YAML & Classic Pipelines, Repos, Deployment Slots, Agent Pools), GitHub Actions, GitHub Copilot (GH-300), GitLab CI/CD, Jenkins, Cobertura"),
        ("Containers, AI & Programming", "Docker, Kubernetes (AKS), Python (Django, FastAPI), LangGraph, GenAI / Agentic AI, Grounded RAG & CI Evals, MCP (FastMCP), C# (.NET 8/9), TypeScript, React, Node.js, PowerShell, Bash/Shell"),
        ("Observability, SRE & Data Stores", "Azure Monitor, Application Insights, AWS CloudWatch, Grafana, Prometheus, Datadog, Azure Key Vault, ITIL Incident/Change Mgmt, L3 RCA, MS SQL Server, PostgreSQL, MySQL, MongoDB, Airflow"),
    ]
    story.extend(
        section_block(
            "CORE TECHNICAL COMPETENCIES",
            [Paragraph(f"<b>{cat}:</b> {vals}", styles["skill_row"]) for cat, vals in skills_rows],
            styles,
        )
    )

    experience_blocks = [
        build_entry_block(
            "Technical Lead · Microsoft Certified Forward Deployed Engineer",
            "Wipro",
            "Aug 2025 – Present",
            [
                "Completed the <b>Microsoft Certified Forward Deployed Engineering Program</b> to become one of <b>Wipro's pioneer Microsoft Certified Forward Deployed Engineers</b>, embedding with enterprise stakeholders to ship production Azure, IaC, and Agentic AI / MCP architectures.",
                "Architected modular <b>Terraform</b> lifecycle governance and standardized enterprise <b>Ansible shared roles</b> across <b>Azure and AWS</b>, accelerating infrastructure provisioning by <b>35%</b> and eliminating configuration drift.",
                "Led enhancement of an enterprise <b>GenAI-powered Ansible Playbook Generator</b> (Python, LangGraph, Node.js) integrated with <b>GitLab CI/CD</b> quality gates, reducing manual playbook authoring effort by <b>60%</b> and raising deployment accuracy by <b>45%</b>.",
                "Engineered automated <b>GitLab CI/CD pipelines</b> for validation, compliance testing, and continuous delivery of hybrid cloud automation assets, while serving as <b>Level 3 escalation lead</b> and cutting complex incident MTTR by <b>25%</b>.",
            ],
            styles,
        ),
        build_entry_block(
            "DevOps Engineer",
            "AAPC",
            "May 2021 – Aug 2025",
            [
                "Designed and governed multi-stage <b>CI/CD pipelines</b> in <b>Azure DevOps and GitHub Actions</b>, significantly increasing release velocity and deployment reliability across healthcare production applications.",
                "Automated multi-cloud infrastructure provisioning via <b>Terraform</b> and configuration management via <b>Ansible</b> across <b>Azure and AWS</b> for deterministic, repeatable environment builds.",
                "Containerized enterprise workloads with <b>Docker</b> and orchestrated production <b>Kubernetes (AKS)</b> clusters with load balancing and high availability while hardening IAM, network topology, and cloud spend.",
                "Authored <b>PowerShell and Bash</b> automation tooling and proactive observability/load-balancing strategies across <b>Linux</b>, databases, and virtualization platforms (Hyper-V, VMware) to streamline SDLC operations.",
            ],
            styles,
        ),
        build_entry_block(
            "Engineer",
            "Mindtree Limited",
            "Apr 2018 – May 2021",
            [
                "Executed <b>ITIL-aligned incident, change, and problem management</b> across enterprise <b>Azure and AWS</b> estates while upholding strict availability SLAs.",
                "Delivered <b>24x7 Microsoft VSO / Azure DevOps Engineering Operations</b> and supported <b>Aberdeen Standard Investments (ASI)</b> platforms (<b>Data Bridge, Data Lab, FMC</b>), conducting health assessments across <b>24+ applications</b>.",
                "Developed <b>Python and Shell</b> operational automation scripts and managed data integration workflows across <b>MS SQL Server, MySQL, and MongoDB</b>, partnering cross-functionally to resolve systemic bottlenecks.",
            ],
            styles,
        ),
    ]
    story.extend(section_block("PROFESSIONAL EXPERIENCE", experience_blocks, styles))

    # Intentional clean break to Page 2
    story.append(PageBreak())

    # Page 2: Enterprise Projects, Open-Source Blueprints, Certifications, Enablement & Education
    project_blocks = [
        build_entry_block(
            "Ansible Playbook Generator | U.S. Bank",
            "GenAI & IaC",
            "18 Months",
            [
                "Led architecture of an autonomous GenAI-powered Ansible Playbook Generator using <b>Python, LangGraph, Node.js, and Generative AI</b> integrated with <b>GitLab CI/CD</b> quality gates, dynamically resolving role dependencies, validations, and error handling.",
                "Reduced manual scripting effort by <b>60%</b>, improved deployment accuracy by <b>45%</b>, and accelerated delivery cycles by <b>35%</b> through self-service enterprise templates and compliance-checked recommendations.",
            ],
            styles,
        ),
        build_entry_block(
            "Enterprise Ansible Automation Standardization | U.S. Bank",
            "Platform Engineering",
            "20 Months",
            [
                "Directed enterprise standardization across multiple engineering teams by designing a centralized <b>Ansible shared-role repository</b> for provisioning, OS patching, configuration, and deployment integrated with <b>GitLab CI/CD</b>—cutting manual ops effort by <b>40%</b> and accelerating deployments by <b>35%</b>.",
            ],
            styles,
        ),
        build_entry_block(
            "Novel Approaches for Data Transmission in Financial Institutions | Enterprise BFSI",
            "Data & Cloud",
            "24 Months",
            [
                "Designed a scalable cloud-native financial data transmission framework built with <b>Apache Airflow</b> and <b>Azure Data Factory</b>, automating secure ingestion, schema validation, dependency orchestration, scheduling, and end-to-end monitoring.",
            ],
            styles,
        ),
        build_entry_block(
            "ASI Central Services Platform (Data Bridge / Data Lab / FMC)",
            "Aberdeen Standard Investments",
            "23 Months · Azure",
            [
                "Delivered cloud operations for the Central Services Platform managing enterprise financial data pipelines, <b>Microsoft SQL Server</b> estates, and <b>Azure DevOps</b> processes; performed architecture health assessments across <b>24+ applications</b> to mitigate operational risk.",
            ],
            styles,
        ),
        build_entry_block(
            "MS VSO 24x7 Engineering Operations",
            "Microsoft",
            "10 Months · SRE",
            [
                "Provided <b>24x7 live-site support</b> for <b>Azure DevOps Services (VSTS/VSO)</b>, leading critical incident bridge calls, Root Cause Analysis (RCA), problem management, post-incident reviews, and executive stakeholder communications.",
            ],
            styles,
        ),
        build_entry_block(
            "CI/CD Modernization: Azure DevOps (Java & Python) & Jenkins/Docker (PHP)",
            "Release Ops",
            "3 Months · CI/CD",
            [
                "Built <b>Azure Repos</b> Classic & YAML pipelines deploying Java and Python apps to <b>Azure App Services</b> with deployment slots and self-hosted agent pools; implemented automated <b>Jenkins + Docker</b> pipelines with unit tests and <b>Cobertura</b> coverage gates.",
            ],
            styles,
        ),
        build_entry_block(
            f'Forward Deployed, Agentic AI &amp; Full-Stack Blueprints ({link_html("https://github.com/Shubhankart101", "github.com/Shubhankart101")})',
            "",
            "Open Source",
            [
                f'{link_html("https://github.com/Shubhankart101/msfde-uc004-healthcare-lab", "msfde-uc004-healthcare-lab")} &amp; {link_html("https://github.com/Shubhankart101/msfde-uc007-fs-lab", "msfde-uc007-fs-lab")} (Microsoft FDE Healthcare &amp; Financial Services architectures); '
                f'{link_html("https://github.com/Shubhankart101/production-rag-qa", "production-rag-qa")} &amp; {link_html("https://github.com/Shubhankart101/DiscoverAndUseLocalMCP", "DiscoverAndUseLocalMCP")} (LangGraph RAG evals &amp; stdio MCP host); '
                f'{link_html("https://github.com/Shubhankart101/DevTrack", "DevTrack")} (Django + Terraform Azure), {link_html("https://github.com/Shubhankart101/SubLedger", "SubLedger")} (FastAPI), {link_html("https://github.com/Shubhankart101/WEB_API_L3", "WEB_API_L1–L3")} (.NET 8/9 Clean Arch, 23 xUnit tests), '
                f'{link_html("https://github.com/Shubhankart101/India-s-Journey", "India-s-Journey")}, &amp; {link_html("https://github.com/Shubhankart101/Shubhankart101", "Shubhankart101")} (Azure Static Web Apps via Terraform).',
            ],
            styles,
        ),
    ]
    story.extend(section_block("KEY ENTERPRISE & FORWARD DEPLOYED PROJECTS", project_blocks, styles))

    cert_bullets = [
        bullet_paragraph(
            "<b>Forward Deployed Program (Wipro Pioneer Cohort):</b> <b>Microsoft Certified Forward Deployed Engineer</b> — Completed the Microsoft Certified Forward Deployed Engineering Program (among Wipro's pioneer cohort).",
            styles,
        ),
        bullet_paragraph(
            "<b>AI &amp; IaC Specialist:</b> <b>Microsoft Certified: GitHub Copilot (GH-300)</b> <i>(Valid Aug 2028)</i> · <b>HashiCorp Certified: Terraform Associate (003)</b> <i>(Valid 2028)</i>.",
            styles,
        ),
        bullet_paragraph(
            "<b>Microsoft Expert &amp; Architect (2028):</b> DevOps Engineer Expert · Azure Solutions Architect Expert · Agentic AI Business Solutions Architect.",
            styles,
        ),
        bullet_paragraph(
            "<b>Microsoft Role-Based Associate (Valid 2028):</b> Azure Administrator Associate · Azure AI Apps and Agents Developer Associate · Machine Learning Operations (MLOps) Engineer Associate.",
            styles,
        ),
        bullet_paragraph(
            "<b>Microsoft Certified Fundamentals (5) &amp; Core Foundational (3):</b> Azure Fundamentals (AZ-900) · Azure Data Fundamentals (DP-900) · Azure AI Fundamentals (AI-900) · Power Platform Fundamentals (PL-900) · Security, Compliance, and Identity Fundamentals (SC-900) · Python For Everybody · GSM and Telecommunications · GSM and Communications.",
            styles,
        ),
    ]
    story.extend(section_block(f"CERTIFICATIONS & CREDENTIALS ({certs} VERIFIED)", cert_bullets, styles))

    enablement_bullets = [
        bullet_paragraph(
            "<b>Microsoft Certified Trainer (5 Years):</b> Designed and delivered enterprise workshops and production outage simulation labs across Azure, Azure DevOps, Terraform, Ansible, Kubernetes/Docker, scripting, and RCA across <b>BFSI</b>, <b>Healthcare</b>, and <b>Technology</b>.",
            styles,
        ),
        bullet_paragraph(
            "<b>7 Open-Source Interview &amp; Tiered Lab Curricula (150-Question Banks):</b> Authored beginner-to-advanced labs across Terraform, Ansible, Kubernetes/Docker, GitLab CI/CD, Python, PowerShell, and Shell/Bash.",
            styles,
        ),
    ]
    story.extend(section_block("TECHNICAL ENABLEMENT & OPEN-SOURCE LEADERSHIP", enablement_bullets, styles))

    education_lines = [
        Paragraph(
            "<b>M.A. | Political Science</b> — Indira Gandhi National Open University (IGNOU), Delhi <i>(2025 · 61%)</i> &nbsp;|&nbsp; "
            "<b>B.Tech / B.E. | Electronics</b> — UPES, Dehradun <i>(2017 · Pass)</i>",
            styles["meta_line"],
        ),
        Paragraph(
            "<b>Internship — GSM and Communication, Airtel</b> <i>(3 Months · Vikaspuri MSC, New Delhi &amp; UP East, Lucknow)</i>: "
            "Monitored 3G UMTS FDD radio KPIs (Throughput, BBH, NBH, Ec/Io Ratio, RSCP, RSSI) and evaluated data-mining classifiers on an Intrusion Detection System (IDS) dataset.",
            styles["meta_line"],
        ),
        Paragraph(
            "<b>CBSE XII &amp; X (English):</b> 82% (2013, 2011) &nbsp;|&nbsp; "
            "<b>Languages:</b> English, Hindi &nbsp;|&nbsp; <b>Interests:</b> Technical Blogging, Horology, Motorcycle Restoration",
            styles["meta_line"],
        ),
        Paragraph(
            "<b>Core Focus:</b> Microsoft Certified Forward Deployed Engineer · Technical Lead (Azure DevOps, Multi-Cloud IaC &amp; Agentic AI / MCP)",
            styles["meta_line"],
        ),
    ]
    story.extend(section_block("EDUCATION, INTERNSHIP & ADDITIONAL INFORMATION", education_lines, styles))

    return story


def generate_pdf(output_path: Path) -> dict:
    """Build the 2-page ATS PDF resume at output_path and return page count & fill metrics."""
    fonts = register_fonts()
    styles = build_styles(fonts)
    doc = ResumeDocTemplate(
        str(output_path),
        fonts=fonts,
        pagesize=LETTER,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=MARGIN_TOP,
        bottomMargin=MARGIN_BOTTOM,
        title="Shubhankar Thapliyal - Resume",
        author="Shubhankar Thapliyal",
        subject="Microsoft Certified Forward Deployed Engineer & Technical Lead Resume",
    )
    story = build_story(styles)
    doc.build(story)
    return {
        "pages": len(doc.page_fill_ratios),
        "fill_ratios": doc.page_fill_ratios,
    }


def main():
    metrics = generate_pdf(PRIMARY_PDF)
    FRONTEND_PUBLIC_PDF.write_bytes(PRIMARY_PDF.read_bytes())
    print(
        f"Generated {PRIMARY_PDF} ({PRIMARY_PDF.stat().st_size} bytes, "
        f"pages={metrics['pages']}, fill={metrics['fill_ratios']}) "
        f"and synced {FRONTEND_PUBLIC_PDF}."
    )


if __name__ == "__main__":
    main()
