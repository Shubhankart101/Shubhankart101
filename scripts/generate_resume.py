"""Generate an ATS-optimized, single-column 2-page vector PDF resume and sync it to frontend public assets.

ATS design rules: no tables or images for content, standard section headings, one-line
"Title - Company | Dates" entries, "Category: a, b, c" skill lines, plain-text contact details,
and the candidate name as the first text in the PDF stream.
"""

import json
from datetime import datetime
from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
)

ROOT = Path(__file__).resolve().parent.parent
PRIMARY_PDF = ROOT / "RESUME.pdf"
FRONTEND_PUBLIC_PDF = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME.pdf"
ONE_PAGE_PDF = ROOT / "RESUME-1PAGE.pdf"
FRONTEND_PUBLIC_ONE_PAGE_PDF = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME-1PAGE.pdf"
RESUME_MARKDOWN = ROOT / "RESUME.md"
FRONTEND_PUBLIC_TEXT = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME.txt"
PROFILE_JSON_PATH = ROOT / "portfolio-website" / "frontend" / "public" / "profile.json"

RESUME_KEYWORDS = (
    "Microsoft Certified Forward Deployed Engineer, Azure, AWS, DevOps, Terraform, Ansible, Kubernetes, Docker, "
    "CI/CD, Azure DevOps, GitHub Actions, GitLab CI/CD, Python, LangGraph, MCP, Generative AI, Infrastructure as Code"
)


def load_resume_metrics() -> dict:
    """Load synced career/GitHub metrics from profile.json with safe defaults."""
    defaults = {
        "years_experience": 8,
        "credentials_count": 18,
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


INK = colors.HexColor("#0B2545")
ACCENT = colors.HexColor("#0B7285")
ACCENT_HEX = "#0B7285"
HIGHLIGHT = colors.HexColor("#F59E0B")
TINT = colors.HexColor("#E3F4F6")
SOFT_RULE = colors.HexColor("#9FD3DB")
BODY = colors.HexColor("#1E293B")
MUTED = colors.HexColor("#475569")
RULE = colors.HexColor("#94A3B8")

MARGIN_X = 0.55 * inch
MARGIN_TOP = 0.42 * inch
MARGIN_BOTTOM = 0.50 * inch
CONTENT_WIDTH = LETTER[0] - 2 * MARGIN_X


def _register_family(family_name: str, paths: dict[str, Path]) -> dict[str, str] | None:
    if not all(path.is_file() for path in paths.values()):
        return None
    reg_id = family_name
    bold_id = f"{family_name}-Bold"
    ital_id = f"{family_name}-Italic"
    bi_id = f"{family_name}-BoldItalic"
    pdfmetrics.registerFont(TTFont(reg_id, str(paths["regular"])))
    pdfmetrics.registerFont(TTFont(bold_id, str(paths["bold"])))
    pdfmetrics.registerFont(TTFont(ital_id, str(paths["italic"])))
    pdfmetrics.registerFont(TTFont(bi_id, str(paths["bold_italic"])))
    pdfmetrics.registerFontFamily(
        family_name,
        normal=reg_id,
        bold=bold_id,
        italic=ital_id,
        boldItalic=bi_id,
    )
    return {"regular": reg_id, "bold": bold_id, "italic": ital_id}


def register_fonts() -> dict[str, str]:
    """Use crisp Segoe UI on Windows or Liberation Sans on Linux, falling back cleanly to Helvetica."""
    win_fonts = Path(r"C:\Windows\Fonts")
    segoe = _register_family(
        "ExecutiveSans",
        {
            "regular": win_fonts / "segoeui.ttf",
            "bold": win_fonts / "segoeuib.ttf",
            "italic": win_fonts / "segoeuii.ttf",
            "bold_italic": win_fonts / "segoeuiz.ttf",
        },
    )
    if segoe:
        return segoe

    linux_liberation = Path("/usr/share/fonts/truetype/liberation")
    liberation = _register_family(
        "ExecutiveSans",
        {
            "regular": linux_liberation / "LiberationSans-Regular.ttf",
            "bold": linux_liberation / "LiberationSans-Bold.ttf",
            "italic": linux_liberation / "LiberationSans-Italic.ttf",
            "bold_italic": linux_liberation / "LiberationSans-BoldItalic.ttf",
        },
    )
    if liberation:
        return liberation

    calibri = _register_family(
        "ResumeSans",
        {
            "regular": win_fonts / "calibri.ttf",
            "bold": win_fonts / "calibrib.ttf",
            "italic": win_fonts / "calibrii.ttf",
            "bold_italic": win_fonts / "calibriz.ttf",
        },
    )
    if calibri:
        return calibri

    return {
        "regular": "Helvetica",
        "bold": "Helvetica-Bold",
        "italic": "Helvetica-Oblique",
    }


def build_styles(fonts: dict[str, str]) -> dict[str, ParagraphStyle]:
    """Define clean, high-contrast typography that extracts as plain reading-order text."""
    base = getSampleStyleSheet()
    reg, bold, ital = fonts["regular"], fonts["bold"], fonts["italic"]

    def style(name: str, **kwargs) -> ParagraphStyle:
        kwargs.setdefault("textColor", BODY)
        return ParagraphStyle(name, parent=base["Normal"], alignment=TA_LEFT, **kwargs)

    return {
        "name": style("Name", fontName=bold, fontSize=25, leading=30, textColor=INK, spaceAfter=9),
        "headline": style("Headline", fontName=bold, fontSize=10.2, leading=13, textColor=ACCENT, spaceAfter=1),
        "tagline": style("Tagline", fontName=ital, fontSize=8.8, leading=11.6, textColor=MUTED, spaceAfter=2),
        "contact": style("Contact", fontName=reg, fontSize=8.8, leading=12, textColor=BODY),
        "section": style("Section", fontName=bold, fontSize=10.8, leading=13, textColor=ACCENT, spaceBefore=4.5, spaceAfter=0),
        "body": style("Body", fontName=reg, fontSize=8.8, leading=11.8),
        "skill": style("Skill", fontName=reg, fontSize=8.7, leading=11.6, spaceAfter=1.8),
        "entry": style("Entry", fontName=bold, fontSize=9.6, leading=12.6, textColor=INK, spaceBefore=5.0, spaceAfter=1.2),
        "bullet": style(
            "Bullet",
            fontName=reg,
            fontSize=8.7,
            leading=11.4,
            leftIndent=12,
            bulletIndent=2,
            bulletColor=ACCENT,
            spaceAfter=1.3,
        ),
    }


class SectionRule(Flowable):
    """Teal hairline with a short amber lead-in; purely graphical, so it adds no extractable text."""

    def __init__(self, width=None, space_before=1.5, space_after=3.5):
        super().__init__()
        self.rule_width = width
        self.space_before = space_before
        self.space_after = space_after

    def wrap(self, avail_width, avail_height):
        self.width = self.rule_width or avail_width
        self.height = self.space_before + 2.4 + self.space_after
        return self.width, self.height

    def draw(self):
        y = self.space_after
        self.canv.setStrokeColor(ACCENT)
        self.canv.setLineWidth(0.8)
        self.canv.line(0, y + 0.8, self.width, y + 0.8)
        self.canv.setStrokeColor(HIGHLIGHT)
        self.canv.setLineWidth(2.4)
        self.canv.line(0, y + 0.8, 0.55 * inch, y + 0.8)


def section_block(title: str, flowables: list, styles: dict) -> list:
    """Standard heading plus an accent rule, kept together with the first content block."""
    header = [
        Paragraph(title, styles["section"]),
        SectionRule(),
    ]
    if not flowables:
        return header
    first = flowables[0]
    first_items = list(first._content) if isinstance(first, KeepTogether) else [first]
    return [KeepTogether(header + first_items)] + flowables[1:]


def bullet(text: str, styles: dict) -> Paragraph:
    return Paragraph(text, styles["bullet"], bulletText="\u2022")


def entry_block(title: str, org: str, date_label: str, bullets: list[str], styles: dict) -> KeepTogether:
    """One-line 'Title - Company | Dates' header followed by verb-led bullets."""
    head = title if not org else f"{title} \u2014 {org}"
    if date_label:
        head = f'{head} <font color="{ACCENT_HEX}" name="{styles["entry"].fontName}">| {date_label}</font>'
    items = [Paragraph(head, styles["entry"])]
    items.extend(bullet(text, styles) for text in bullets)
    return KeepTogether(items)


def skill_line(category: str, values: str, styles: dict) -> Paragraph:
    return Paragraph(f'<font color="{ACCENT_HEX}"><b>{category}:</b></font> {values}', styles["skill"])


def draw_top_accent(canvas, doc):
    """Two-tone bar across the top of every page, plus a tinted band behind the page-1 header."""
    canvas.saveState()
    bar_h = 0.09 * inch
    canvas.setFillColor(ACCENT)
    canvas.rect(0, LETTER[1] - bar_h, LETTER[0], bar_h, fill=1, stroke=0)
    canvas.setFillColor(HIGHLIGHT)
    canvas.rect(LETTER[0] * 0.78, LETTER[1] - bar_h, LETTER[0] * 0.22, bar_h, fill=1, stroke=0)
    band_h = getattr(doc, "header_band_height", 0)
    if canvas.getPageNumber() == 1 and band_h:
        canvas.setFillColor(TINT)
        canvas.rect(0, LETTER[1] - bar_h - band_h, LETTER[0], band_h, fill=1, stroke=0)
    canvas.restoreState()


def draw_page_footer(fonts: dict[str, str], total_pages: int):
    """Render the footer after flowables so the page text stream starts with the candidate name."""
    def _draw(canvas, doc):
        canvas.saveState()
        page_num = canvas.getPageNumber()
        canvas.setStrokeColor(RULE)
        canvas.setLineWidth(0.5)
        canvas.line(MARGIN_X, 0.38 * inch, LETTER[0] - MARGIN_X, 0.38 * inch)
        canvas.setFont(fonts["regular"], 7.6)
        canvas.setFillColor(MUTED)
        canvas.drawString(
            MARGIN_X,
            0.24 * inch,
            "Shubhankar Thapliyal \u00b7 Microsoft Certified Forward Deployed Engineer & Technical Lead \u00b7 github.com/Shubhankart101",
        )
        canvas.setFont(fonts["bold"], 7.6)
        canvas.setFillColor(INK)
        canvas.drawRightString(LETTER[0] - MARGIN_X, 0.24 * inch, f"Page {page_num} of {total_pages}")
        canvas.restoreState()

    return _draw


class ResumeDocTemplate(BaseDocTemplate):
    """Single-frame template that records the vertical fill ratio of each page."""

    def __init__(self, filename: str, fonts: dict[str, str], total_pages: int = 2, **kwargs):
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
                    onPageEnd=draw_page_footer(fonts, total_pages),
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


def link_html(url: str, label: str, hex_color: str = ACCENT_HEX) -> str:
    return f'<a href="{url}" color="{hex_color}">{label}</a>'


def build_header(styles: dict, metrics: dict) -> list:
    """Plain-text header: name, headline, tagline and two contact lines."""
    years = int(metrics.get("years_experience") or 8)
    repos = int(metrics.get("public_repositories") or 55)
    sep = " &nbsp;|&nbsp; "
    contact_1 = sep.join(
        [
            "New Delhi, India",
            "+91 9760624933",
            link_html("mailto:shubhankar.thapliyal@gmail.com", "shubhankar.thapliyal@gmail.com"),
            f"{years}+ Years Experience",
        ]
    )
    contact_2 = sep.join(
        [
            link_html("https://www.linkedin.com/in/shubhankarthapliyal", "linkedin.com/in/shubhankarthapliyal"),
            link_html("https://github.com/Shubhankart101", f"github.com/Shubhankart101 ({repos} repos)"),
            link_html("https://shubhankart101.github.io/Shubhankart101/", "Portfolio"),
            link_html("https://mango-grass-0add8fa00.8.azurestaticapps.net/", "3D &amp; Classic Live Site"),
        ]
    )
    return [
        Paragraph("Shubhankar Thapliyal", styles["name"]),
        Paragraph("Technical Lead | Microsoft Certified Forward Deployed Engineer | Azure &amp; AWS DevOps", styles["headline"]),
        Paragraph(
            "Wipro First Cohort: Microsoft Certified Forward Deployed Engineer &middot; GH-300: GitHub Copilot &middot; Multi-Cloud Azure &amp; AWS",
            styles["tagline"],
        ),
        Paragraph(contact_1, styles["contact"]),
        Paragraph(contact_2, styles["contact"]),
        Paragraph(f"Updated {datetime.now():%B %Y}", styles["tagline"]),
        Spacer(1, 5),
    ]


def build_compact_story(styles: dict, metrics: dict) -> list:
    """Build a recruiter-focused one-page version without shrinking the type."""
    years = int(metrics.get("years_experience") or 8)
    story = build_header(styles, metrics)
    summary = (
        f"Technical Lead and Microsoft Certified Forward Deployed Engineer with {years}+ years across Azure and AWS. "
        "Delivers Terraform and Ansible automation, CI/CD, Kubernetes, and enterprise Agentic AI solutions."
    )
    story.extend(section_block("PROFESSIONAL SUMMARY", [Paragraph(summary, styles["body"])], styles))
    skills = [
        ("Cloud", "Microsoft Azure, AWS, Azure DevOps, AKS, App Services"),
        ("Automation", "Terraform, Ansible, Docker, Kubernetes, CI/CD, GitHub Actions, GitLab, Jenkins"),
        ("Engineering", "Python, PowerShell, Bash, LangGraph, MCP, Generative AI, SQL, MongoDB, Apache Airflow"),
    ]
    story.extend(section_block("TECHNICAL SKILLS", [skill_line(category, values, styles) for category, values in skills], styles))
    impact = [
        "Accelerated multi-cloud infrastructure deployments by <b>35%</b> using modular Terraform.",
        "Reduced GenAI Ansible Generator scripting effort by <b>60%</b> and improved deployment accuracy by <b>45%</b>.",
        "Reduced Level 3 incident resolution time by <b>25%</b> through automation and root-cause analysis.",
    ]
    story.extend(section_block("SELECTED IMPACT", [bullet(text, styles) for text in impact], styles))
    experience = [
        entry_block(
            "Technical Lead · Microsoft Certified Forward Deployed Engineer",
            "Wipro",
            "Aug 2025 – Present",
            [
                "Completed the Microsoft Certified Forward Deployed Engineering Program as one of Wipro's first cohort; delivers embedded Azure, IaC, and Agentic AI/MCP solutions.",
                "Architected shared Ansible roles and multi-cloud Terraform; supported GitLab CI/CD and enterprise GenAI automation.",
            ],
            styles,
        ),
        entry_block(
            "DevOps Engineer",
            "AAPC",
            "May 2021 – Aug 2025",
            [
                "Built Azure DevOps and GitHub CI/CD workflows; automated Azure/AWS infrastructure using Terraform and Ansible.",
                "Containerized applications with Docker and Kubernetes; developed Bash and PowerShell operations automation.",
            ],
            styles,
        ),
        entry_block(
            "Engineer",
            "Mindtree Limited",
            "Apr 2018 – May 2021",
            [
                "Supported Azure DevOps engineering operations, ITIL incident/change management, and data platforms; automated tasks with Python and Shell.",
            ],
            styles,
        ),
    ]
    story.extend(section_block("PROFESSIONAL EXPERIENCE", experience, styles))
    story.extend(section_block(
        "SELECTED ENTERPRISE PROJECTS",
        [
            Paragraph(
                "<b>US Bank — Ansible Playbook Generator:</b> Python, LangGraph, Node.js, Generative AI, and GitLab CI/CD; "
                "reduced manual scripting by 60% and improved accuracy by 45%.",
                styles["skill"],
            ),
            Paragraph(
                "<b>US Bank — Ansible Automation:</b> standardized shared roles for provisioning and configuration; "
                "reduced manual effort by 40%.",
                styles["skill"],
            ),
        ],
        styles,
    ))
    credentials = int(metrics.get("credentials_count") or 18)
    story.extend(section_block(
        "CERTIFICATIONS & EDUCATION",
        [
            Paragraph(
                f"<b>Certifications ({credentials}):</b> Microsoft Certified Forward Deployed Engineer; GH-300; "
                "DevOps Engineer Expert; Azure Solutions Architect Expert; Terraform Associate (003).",
                styles["skill"],
            ),
            Paragraph(
                "<b>Education:</b> M.A. Political Science, IGNOU (2025); B.Tech/B.E. Electronics, UPES (2017).",
                styles["skill"],
            ),
        ],
        styles,
    ))
    return story


def build_story(styles: dict, compact: bool = False) -> list:
    """Assemble the 2-page single-column ATS resume story."""
    metrics = load_resume_metrics()
    years = int(metrics.get("years_experience") or 8)
    certs = int(metrics.get("credentials_count") or 18)
    repos = int(metrics.get("public_repositories") or 55)
    orig = int(metrics.get("source_repositories") or 42)
    if compact:
        return build_compact_story(styles, metrics)
    story = build_header(styles, metrics)

    summary_text = (
        "Results-driven DevOps Engineer, Technical Lead, and <b>Microsoft Certified Forward Deployed Engineer</b> "
        "(completed the <b>Microsoft Certified Forward Deployed Engineering Program</b> \u2014 one of <b>Wipro's first cohort</b>) "
        f"with <b>{years}+ years of experience</b> designing, automating, and managing cloud-agnostic solutions across <b>Azure and AWS</b>. "
        "Builds resilient CI/CD pipelines with <b>Azure DevOps, GitHub, and GitLab</b>, delivers Infrastructure as Code with "
        "<b>Terraform and Ansible</b>, and orchestrates containerized workloads with <b>Docker and Kubernetes</b>. Monitors with "
        "<b>Azure Monitor, App Insights, and CloudWatch</b>, scripts in <b>Bash, PowerShell, and Python</b>, and delivers "
        "<b>Agentic AI / LangGraph / MCP</b> solutions for enterprise customers."
    )
    story.extend(section_block("PROFESSIONAL SUMMARY", [Paragraph(summary_text, styles["body"])], styles))

    achievements = [
        "Accelerated infrastructure deployments by <b>35%</b> with modular <b>Terraform</b> IaC across Azure and AWS.",
        "Cut manual playbook scripting by <b>60%</b> and raised deployment accuracy by <b>45%</b> with a GenAI Ansible Playbook Generator (US Bank).",
        "Reduced Level 3 incident resolution time by <b>25%</b> through root cause analysis, automation, and proactive monitoring.",
        f"Earned <b>{certs} verified credentials</b> including Microsoft Certified FDE, GH-300 GitHub Copilot, and Terraform Associate (003); "
        f"maintain <b>{repos} public GitHub repositories ({orig} original)</b>.",
    ]
    story.extend(section_block("KEY ACHIEVEMENTS", [bullet(text, styles) for text in achievements], styles))

    skills = [
        ("Cloud &amp; Virtualization", "Microsoft Azure (App Services, Data Factory, AKS, Key Vault), AWS, Hybrid Cloud, Linux, Hyper-V, VMware"),
        ("CI/CD &amp; Source Control", "Azure DevOps (YAML &amp; Classic Pipelines, Repos, Deployment Slots, Agent Pools), GitHub, GitHub Actions, GitLab CI/CD, Jenkins, Cobertura"),
        ("Infrastructure as Code", "Terraform (Modular IaC, State &amp; Drift Governance), Ansible (Enterprise Shared Roles &amp; Playbooks), Infrastructure Automation"),
        ("Containers &amp; Observability", "Docker, Kubernetes, Azure Monitor, App Insights, AWS CloudWatch, Grafana, Datadog, Load Balancing, ITIL"),
        ("Programming, AI &amp; Data", "Bash, PowerShell, Python, Node.js, C# (.NET 8/9), LangGraph, MCP, GitHub Copilot (GH-300), MS SQL Server, MySQL, MongoDB, Apache Airflow"),
    ]
    story.extend(section_block("TECHNICAL SKILLS", [skill_line(cat, vals, styles) for cat, vals in skills], styles))

    experience_blocks = [
        entry_block(
            "Technical Lead \u00b7 Microsoft Certified Forward Deployed Engineer",
            "Wipro",
            "Aug 2025 \u2013 Present",
            [
                "Completed the <b>Microsoft Certified Forward Deployed Engineering Program</b> to become one of <b>Wipro's first Microsoft Certified Forward Deployed Engineers</b>, delivering embedded customer Azure, IaC, and Agentic AI / MCP architectures.",
                "Architected shared <b>Ansible roles</b> supporting multi-cloud environments (<b>AWS and Azure</b>), reducing configuration drift.",
                "Leveraged <b>Terraform</b> for multi-cloud infrastructure provisioning, accelerating deployments by <b>35%</b>.",
                "Automated multi-stage <b>GitLab CI/CD</b> pipelines for infrastructure validation and delivery, and enhanced an enterprise <b>GenAI-powered Ansible Generator</b> cutting manual scripting by <b>60%</b> and raising accuracy by <b>45%</b>.",
                "Managed <b>Level 3 escalations</b>, performing deep root cause analysis and reducing incident resolution times by <b>25%</b>.",
            ],
            styles,
        ),
        entry_block(
            "DevOps Engineer",
            "AAPC",
            "May 2021 \u2013 Aug 2025",
            [
                "Implemented CI/CD workflows via <b>Azure DevOps and GitHub</b>, significantly increasing deployment frequency and software reliability.",
                "Automated cloud provisioning and configuration management using <b>Terraform and Ansible</b> across <b>Azure and AWS</b>.",
                "Containerized enterprise applications using <b>Docker</b> and managed orchestrated deployments using <b>Kubernetes</b>.",
                "Developed automation tools in <b>Bash and PowerShell</b>, reducing manual operations.",
                "Implemented proactive monitoring and load-balancing strategies across <b>Linux</b>, virtualization, and database infrastructure.",
            ],
            styles,
        ),
        entry_block(
            "Engineer",
            "Mindtree Limited",
            "Apr 2018 \u2013 May 2021",
            [
                "Executed <b>ITIL-based incident, change, and service management</b> across <b>Azure and AWS</b> environments, maintaining high SLAs.",
                "Delivered <b>Azure DevOps Engineering Operations</b>, supporting <b>ASI Azure projects</b> including <b>Data Bridge, Data Lab, and FMC</b>.",
                "Created operational automation scripts using <b>Python and Shell</b> to reduce repetitive operational toil.",
                "Managed data integration workflows and operational support across <b>MS SQL Server, MySQL, and MongoDB</b>.",
            ],
            styles,
        ),
    ]
    story.extend(section_block("PROFESSIONAL EXPERIENCE", experience_blocks, styles))

    story.append(PageBreak())

    project_blocks = [
        entry_block(
            "Ansible Playbook Generator",
            "US Bank \u00b7 GenAI & IaC",
            "18 Months",
            [
                "Led development of an AI-powered Ansible Playbook Generator using <b>Python, LangGraph, Node.js, and Generative AI</b> integrated with <b>GitLab CI/CD</b>, dynamically resolving dependencies, validations, and error handling.",
                "Cut manual scripting effort by <b>60%</b>, improved deployment accuracy by <b>45%</b>, and accelerated delivery by <b>35%</b> through intelligent automation and compliance-driven recommendations.",
            ],
            styles,
        ),
        entry_block(
            "Ansible Automation Team",
            "US Bank \u00b7 Platform Engineering",
            "20 Months",
            [
                "Designed a centralized <b>Ansible shared-role repository</b> standardized across engineering teams for provisioning, patching, configuration, and deployment with <b>GitLab CI/CD</b>, reducing manual effort by <b>40%</b> and speeding deployments by <b>35%</b>.",
            ],
            styles,
        ),
        entry_block(
            "Novel Approaches for Data Transmission in Financial Institutions",
            "Data & Cloud",
            "24 Months",
            [
                "Designed a cloud-native financial data transmission framework with <b>Apache Airflow</b> and <b>Azure Data Factory</b>, automating scheduling, validation, dependency management, and monitoring for scalable enterprise workflows.",
            ],
            styles,
        ),
        entry_block(
            "ASI-CSP Azure T&M / ASI Data Bridge T&M / Azure Data Lab Support FMC",
            "Aberdeen Standard Investments",
            "23 Months",
            [
                "Delivered cloud operations for the Central Services Platform spanning Azure services, <b>MS SQL Server</b>, and <b>Azure DevOps</b>; assessed application health across <b>24+ applications</b> to mitigate operational risk.",
            ],
            styles,
        ),
        entry_block(
            "Implementing DevOps Pipelines on Azure DevOps for Java and Python Repositories",
            "Azure DevOps",
            "2 Months",
            [
                "Built Classic Release and YAML CI/CD pipelines via <b>Azure Repos</b>, deploying Java and Python apps to <b>Azure App Services</b> with <b>deployment slots</b>, Microsoft-hosted, and self-hosted <b>agent pools</b>.",
            ],
            styles,
        ),
        entry_block(
            "CI/CD Automation for PHP Web Application Using Jenkins and Docker",
            "Jenkins & Docker",
            "1 Month",
            [
                "Integrated <b>Jenkins</b> with GitHub for commit-triggered builds, unit tests, code coverage tracking via <b>Cobertura</b>, and containerized PHP deployments using <b>Docker</b>.",
            ],
            styles,
        ),
        entry_block(
            "MS VSO Engineering Operations",
            "Microsoft",
            "10 Months",
            [
                "Delivered <b>24x7 operational support</b> for Visual Studio Team Services / Azure DevOps (VSTS/VSO), leading critical incident bridge calls, Root Cause Analysis (RCA), problem management, and post-incident reviews.",
            ],
            styles,
        ),
        entry_block(
            f'Selected Open-Source &amp; FDE Blueprints ({link_html("https://github.com/Shubhankart101", "github.com/Shubhankart101")})',
            "",
            "Open Source",
            [
                f'{link_html("https://github.com/Shubhankart101/msfde-uc004-healthcare-lab", "msfde-uc004-healthcare-lab")}, {link_html("https://github.com/Shubhankart101/msfde-uc007-fs-lab", "msfde-uc007-fs-lab")} (Microsoft FDE blueprints); '
                f'{link_html("https://github.com/Shubhankart101/production-rag-qa", "production-rag-qa")}, {link_html("https://github.com/Shubhankart101/DiscoverAndUseLocalMCP", "DiscoverAndUseLocalMCP")} (LangGraph RAG &amp; MCP); '
                f'{link_html("https://github.com/Shubhankart101/DevTrack", "DevTrack")}, {link_html("https://github.com/Shubhankart101/SubLedger", "SubLedger")}, {link_html("https://github.com/Shubhankart101/WEB_API_L3", "WEB_API_L1\u2013L3")}, {link_html("https://github.com/Shubhankart101/India-s-Journey", "India-s-Journey")}, &amp; {link_html("https://github.com/Shubhankart101/Shubhankart101", "Shubhankart101")}.',
            ],
            styles,
        ),
    ]
    story.extend(section_block("PROJECTS", project_blocks, styles))

    cert_lines = [
        ("FDE &amp; Specialist", "<b>Microsoft Certified Forward Deployed Engineer</b> (Wipro First Cohort), <b>Microsoft Certified: GitHub Copilot (GH-300)</b>, <b>HashiCorp Certified: Terraform Associate (003)</b>"),
        ("Expert &amp; Architect", "DevOps Engineer Expert, Azure Solutions Architect Expert, Agentic AI Business Solutions Architect, Multi-Agent AI Solutions Expert (AI-500)"),
        ("Role Associate", "Azure Administrator Associate, Azure AI Apps and Agents Developer Associate, Machine Learning Operations Engineer Associate"),
        (
            "Fundamentals &amp; Core",
            "Azure Fundamentals, Azure Data Fundamentals, Azure AI Fundamentals, Power Platform Fundamentals, "
            "Security, Compliance, and Identity Fundamentals, Python For Everybody, GSM and Telecommunications, GSM and Communications",
        ),
    ]
    story.extend(
        section_block(
            f"CERTIFICATIONS ({certs} VERIFIED)",
            [skill_line(cat, vals, styles) for cat, vals in cert_lines],
            styles,
        )
    )

    education_lines = [
        "<b>M.A. Political Science</b> \u2014 Indira Gandhi National Open University (IGNOU), Delhi | 2025 \u00b7 61%",
        "<b>B.Tech / B.E. Electronics</b> \u2014 University of Petroleum and Energy Studies (UPES), Dehradun | 2017",
        "<b>12th (CBSE, English)</b> \u2014 82% | 2013 &nbsp;&nbsp; <b>10th (CBSE, English)</b> \u2014 82% | 2011",
        "<b>Internship, GSM and Communication \u2014 Airtel</b> (Airtel MSC Vikaspuri, New Delhi &amp; UP East, Lucknow) | 3 Months: "
        "monitored 3G UMTS FDD radio KPIs (Throughput, BBH, NBH, Ec/Io Ratio, RSCP, RSSI) and evaluated data-mining classifiers on an IDS dataset.",
    ]
    story.extend(
        section_block(
            "EDUCATION & INTERNSHIP",
            [Paragraph(line, styles["skill"]) for line in education_lines],
            styles,
        )
    )

    story.extend(
        section_block(
            "ADDITIONAL INFORMATION",
            [
                skill_line("Languages", "English, Hindi", styles),
                skill_line("Hobbies", "Reading Technical Books, Horology, Motorcycle Restoration", styles),
            ],
            styles,
        )
    )

    return story


def generate_pdf(output_path: Path, compact: bool = False, total_pages: int = 2) -> dict:
    """Build an ATS PDF resume at output_path and return page count and fill metrics."""
    fonts = register_fonts()
    styles = build_styles(fonts)
    if compact:
        for style in styles.values():
            style.fontSize = round(style.fontSize * 1.1, 2)
            style.leading = round(style.leading * 1.1, 2)
            style.spaceBefore *= 1.1
            style.spaceAfter *= 1.1
    doc = ResumeDocTemplate(
        str(output_path),
        fonts=fonts,
        pagesize=LETTER,
        total_pages=total_pages,
        leftMargin=MARGIN_X,
        rightMargin=MARGIN_X,
        topMargin=MARGIN_TOP,
        bottomMargin=MARGIN_BOTTOM,
        title="Shubhankar Thapliyal - Technical Lead & Microsoft Certified Forward Deployed Engineer Resume",
        author="Shubhankar Thapliyal",
        subject="ATS-optimized resume: Azure, AWS, Terraform, Ansible, Kubernetes, CI/CD and Agentic AI",
        keywords=RESUME_KEYWORDS,
    )
    story = build_story(styles, compact=compact)
    # Size the tinted header band to the real header height so it hugs the contact lines.
    header_items = build_header(styles, load_resume_metrics())
    header_height = sum(
        item.wrap(CONTENT_WIDTH, 1000)[1]
        + getattr(getattr(item, "style", None), "spaceBefore", 0)
        + getattr(getattr(item, "style", None), "spaceAfter", 0)
        for item in header_items
    )
    doc.header_band_height = MARGIN_TOP - 0.09 * inch + header_height + 6
    doc.build(story)
    return {
        "pages": len(doc.page_fill_ratios),
        "fill_ratios": doc.page_fill_ratios,
    }


def main():
    metrics = generate_pdf(PRIMARY_PDF)
    FRONTEND_PUBLIC_PDF.write_bytes(PRIMARY_PDF.read_bytes())
    one = generate_pdf(ONE_PAGE_PDF, compact=True, total_pages=1)
    FRONTEND_PUBLIC_ONE_PAGE_PDF.write_bytes(ONE_PAGE_PDF.read_bytes())
    # Plain-text copy for applicant-tracking forms that paste instead of upload.
    FRONTEND_PUBLIC_TEXT.write_text(RESUME_MARKDOWN.read_text(encoding="utf-8"), encoding="utf-8")
    print(f"One-page resume: pages={one['pages']}, fill={one['fill_ratios']}")
    print(
        f"Generated {PRIMARY_PDF} ({PRIMARY_PDF.stat().st_size} bytes, "
        f"pages={metrics['pages']}, fill={metrics['fill_ratios']}) "
        f"and synced {FRONTEND_PUBLIC_PDF}."
    )


if __name__ == "__main__":
    main()
