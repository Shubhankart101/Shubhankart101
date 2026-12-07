"""Generate an executive, catchy, ATS-optimized 2-page vector PDF resume and sync to frontend public assets."""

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


# Executive Midnight Slate + Electric Sky-Cyan + Deep Emerald palette
INK = colors.HexColor("#0F172A")
HEADER_BG = colors.HexColor("#0B192C")
HEADER_BAR = colors.HexColor("#132642")
AZURE = colors.HexColor("#0284C7")
CYAN = colors.HexColor("#38BDF8")
CYAN_LINK = colors.HexColor("#7DD3FC")
TEAL = colors.HexColor("#0F766E")
SLATE = colors.HexColor("#1E293B")
BODY = colors.HexColor("#334155")
MUTED = colors.HexColor("#64748B")
SURFACE = colors.HexColor("#F8FAFC")
SURFACE_ALT = colors.HexColor("#F1F5F9")
SURFACE_BLUE = colors.HexColor("#F0F9FF")
BORDER = colors.HexColor("#CBD5E1")
BORDER_SOFT = colors.HexColor("#E2E8F0")

MARGIN_X = 0.44 * inch
MARGIN_TOP = 0.28 * inch
MARGIN_BOTTOM = 0.40 * inch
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
    """Define high-contrast executive typography while preserving crisp ATS stream extraction."""
    base = getSampleStyleSheet()
    reg, bold, ital = fonts["regular"], fonts["bold"], fonts["italic"]
    return {
        "hero_name": ParagraphStyle(
            "HeroName",
            parent=base["Normal"],
            fontName=bold,
            fontSize=21.5,
            leading=24.0,
            textColor=colors.white,
            spaceAfter=6.0,
        ),
        "hero_role": ParagraphStyle(
            "HeroRole",
            parent=base["Normal"],
            fontName=bold,
            fontSize=9.2,
            leading=11.6,
            textColor=CYAN,
            spaceAfter=2.0,
        ),
        "hero_tagline": ParagraphStyle(
            "HeroTagline",
            parent=base["Normal"],
            fontName=ital,
            fontSize=8.2,
            leading=10.6,
            textColor=colors.HexColor("#CBD5E1"),
            spaceAfter=0,
        ),
        "hero_contact": ParagraphStyle(
            "HeroContact",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.0,
            leading=11.0,
            textColor=colors.HexColor("#E2E8F0"),
        ),
        "kpi_val": ParagraphStyle(
            "KpiVal",
            parent=base["Normal"],
            fontName=bold,
            fontSize=9.8,
            leading=11.4,
            textColor=INK,
            alignment=TA_CENTER,
        ),
        "kpi_lbl": ParagraphStyle(
            "KpiLbl",
            parent=base["Normal"],
            fontName=reg,
            fontSize=7.25,
            leading=9.2,
            textColor=MUTED,
            alignment=TA_CENTER,
        ),
        "section": ParagraphStyle(
            "ExecSection",
            parent=base["Normal"],
            fontName=bold,
            fontSize=9.8,
            leading=12.0,
            textColor=INK,
        ),
        "summary_body": ParagraphStyle(
            "SummaryBody",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.35,
            leading=11.45,
            textColor=SLATE,
        ),
        "skill_cat": ParagraphStyle(
            "SkillCat",
            parent=base["Normal"],
            fontName=bold,
            fontSize=8.05,
            leading=10.7,
            textColor=INK,
        ),
        "skill_val": ParagraphStyle(
            "SkillVal",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.1,
            leading=10.8,
            textColor=BODY,
        ),
        "entry_title": ParagraphStyle(
            "EntryTitle",
            parent=base["Normal"],
            fontName=bold,
            fontSize=8.85,
            leading=11.0,
            textColor=INK,
            alignment=TA_LEFT,
        ),
        "entry_date": ParagraphStyle(
            "EntryDate",
            parent=base["Normal"],
            fontName=bold,
            fontSize=8.0,
            leading=11.0,
            textColor=AZURE,
            alignment=TA_RIGHT,
        ),
        "project_date": ParagraphStyle(
            "ProjectDate",
            parent=base["Normal"],
            fontName=bold,
            fontSize=7.85,
            leading=10.6,
            textColor=TEAL,
            alignment=TA_RIGHT,
        ),
        "bullet": ParagraphStyle(
            "ExecBullet",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.1,
            leading=10.75,
            textColor=BODY,
            leftIndent=12,
            firstLineIndent=-9,
            spaceAfter=1.45,
        ),
        "cert_tier": ParagraphStyle(
            "CertTier",
            parent=base["Normal"],
            fontName=bold,
            fontSize=7.95,
            leading=10.6,
            textColor=INK,
        ),
        "cert_val": ParagraphStyle(
            "CertVal",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.05,
            leading=10.75,
            textColor=BODY,
        ),
        "meta_line": ParagraphStyle(
            "MetaLine",
            parent=base["Normal"],
            fontName=reg,
            fontSize=8.1,
            leading=11.1,
            textColor=SLATE,
        ),
    }


def section_block(title: str, first_flowables: list, styles: dict) -> list:
    """Create a sleek executive section heading bar with accent stripe and baseline divider."""
    section_bar = Table(
        [[Paragraph(title, styles["section"])]],
        colWidths=[CONTENT_WIDTH],
    )
    section_bar.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
                ("LINEBEFORE", (0, 0), (0, -1), 3.0, AZURE),
                ("LINEBELOW", (0, 0), (-1, -1), 0.9, INK),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 3.2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3.2),
            ]
        )
    )
    header = [Spacer(1, 2.2), section_bar, Spacer(1, 3.2)]
    if not first_flowables:
        return header
    first = first_flowables[0]
    if isinstance(first, KeepTogether):
        first_items = list(first._content)
        return [KeepTogether(header + first_items)] + first_flowables[1:]
    return [KeepTogether(header + [first])] + first_flowables[1:]


def bullet_paragraph(text: str, styles: dict) -> Paragraph:
    """Render clean executive bullet using WinAnsi-safe angular marker without list splits."""
    return Paragraph(f'<font color="#0284C7"><b>&rsaquo;</b></font>&nbsp;&nbsp;{text}', styles["bullet"])


def build_entry_block(
    title: str,
    org: str,
    date_label: str,
    bullets: list[str],
    styles: dict,
    *,
    is_current: bool = False,
    date_col_w: float = 1.32 * inch,
    is_project: bool = False,
) -> KeepTogether:
    """Render an executive role or project header strip with shaded card chrome and metric bullets."""
    left_html = title if not org else f'{title} <font color="#0284C7">&mdash; {org}</font>'
    date_style = styles["project_date"] if is_project else styles["entry_date"]
    hdr = Table(
        [[Paragraph(left_html, styles["entry_title"]), Paragraph(date_label, date_style)]],
        colWidths=[CONTENT_WIDTH - date_col_w, date_col_w],
    )
    stripe_color = AZURE if (is_current or is_project) else MUTED
    bg_color = SURFACE_BLUE if is_current else SURFACE_ALT
    hdr.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("BACKGROUND", (0, 0), (-1, -1), bg_color),
                ("LINEBEFORE", (0, 0), (0, -1), 2.5, stripe_color),
                ("LINEBELOW", (0, 0), (-1, -1), 0.4, BORDER_SOFT),
                ("LEFTPADDING", (0, 0), (0, -1), 6),
                ("RIGHTPADDING", (1, 0), (1, -1), 6),
                ("LEFTPADDING", (1, 0), (1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 3.0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3.0),
            ]
        )
    )
    items = [hdr, Spacer(1, 2.2)]
    items.extend(bullet_paragraph(text, styles) for text in bullets)
    items.append(Spacer(1, 1.8))
    return KeepTogether(items)


def draw_top_accent(canvas, doc):
    """Draw a sleek top vector accent bar on continuation pages (Hero Banner anchors Page 1)."""
    if canvas.getPageNumber() == 1:
        return
    canvas.saveState()
    canvas.setFillColor(HEADER_BG)
    canvas.rect(0, LETTER[1] - 0.065 * inch, LETTER[0], 0.065 * inch, fill=1, stroke=0)
    canvas.setFillColor(CYAN)
    canvas.rect(0, LETTER[1] - 0.065 * inch, 2.4 * inch, 0.065 * inch, fill=1, stroke=0)
    canvas.restoreState()


def draw_page_footer(fonts: dict[str, str]):
    """Render clean footer after flowables so Page 1 stream starts with candidate name."""
    def _draw(canvas, doc):
        canvas.saveState()
        page_num = canvas.getPageNumber()
        canvas.setStrokeColor(BORDER)
        canvas.setLineWidth(0.55)
        canvas.line(MARGIN_X, 0.31 * inch, LETTER[0] - MARGIN_X, 0.31 * inch)
        canvas.setFont(fonts["regular"], 7.4)
        canvas.setFillColor(MUTED)
        canvas.drawString(
            MARGIN_X,
            0.18 * inch,
            "Shubhankar Thapliyal · Microsoft Certified Forward Deployed Engineer & Technical Lead · github.com/Shubhankart101",
        )
        canvas.setFont(fonts["bold"], 7.4)
        canvas.setFillColor(INK)
        canvas.drawRightString(LETTER[0] - MARGIN_X, 0.18 * inch, f"Page {page_num} of 2")
        canvas.restoreState()

    return _draw


class ResumeDocTemplate(BaseDocTemplate):
    """Track vertical fill ratios per page while enforcing strict single-column stream order."""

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


def link_html(url: str, label: str, hex_color: str = "#0284C7") -> str:
    return f'<a href="{url}" color="{hex_color}">{label}</a>'


def build_hero_banner(styles: dict, metrics: dict) -> list:
    """Build dark midnight navy executive banner card followed by 5-tile impact scorecard."""
    years = int(metrics.get("years_experience") or 8)
    repos = int(metrics.get("public_repositories") or 55)
    certs = int(metrics.get("credentials_count") or 17)

    contact_line_1 = (
        'New Delhi, India &nbsp;|&nbsp; +91 9760624933 &nbsp;|&nbsp; '
        f'{link_html("mailto:shubhankar.thapliyal@gmail.com", "shubhankar.thapliyal@gmail.com", "#7DD3FC")} '
        f'&nbsp;|&nbsp; <b>{years}+ Years Experience</b>'
    )
    contact_line_2 = (
        f'{link_html("https://www.linkedin.com/in/shubhankarthapliyal", "linkedin.com/in/shubhankarthapliyal", "#7DD3FC")} &nbsp;|&nbsp; '
        f'{link_html("https://github.com/Shubhankart101", f"github.com/Shubhankart101 ({repos} repos)", "#7DD3FC")} &nbsp;|&nbsp; '
        f'{link_html("https://shubhankart101.github.io/Shubhankart101/", "Portfolio", "#7DD3FC")} &nbsp;|&nbsp; '
        f'{link_html("https://mango-grass-0add8fa00.8.azurestaticapps.net/", "3D &amp; Classic Live Site", "#7DD3FC")} &nbsp;|&nbsp; '
        f'{link_html("https://x.com/Shubhankar71721", "x.com/Shubhankar71721", "#7DD3FC")}'
    )

    banner = Table(
        [
            [Paragraph("Shubhankar Thapliyal", styles["hero_name"])],
            [Paragraph("TECHNICAL LEAD &nbsp;|&nbsp; MICROSOFT CERTIFIED FORWARD DEPLOYED ENGINEER &nbsp;|&nbsp; AZURE DEVOPS &amp; AGENTIC AI", styles["hero_role"])],
            [Paragraph("Wipro First Cohort: Microsoft Certified Forward Deployed Engineer &middot; GH-300: GitHub Copilot &middot; Multi-Cloud Azure &amp; AWS", styles["hero_tagline"])],
            [Paragraph(f"{contact_line_1}<br/>{contact_line_2}", styles["hero_contact"])],
        ],
        colWidths=[CONTENT_WIDTH],
    )
    banner.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, 2), HEADER_BG),
                ("BACKGROUND", (0, 3), (0, 3), HEADER_BAR),
                ("LINEBEFORE", (0, 0), (0, -1), 4.0, CYAN),
                ("LINEBELOW", (0, 3), (0, 3), 1.5, CYAN),
                ("LINEABOVE", (0, 3), (0, 3), 0.5, colors.HexColor("#1E3A5F")),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (0, 0), 8.0),
                ("BOTTOMPADDING", (0, 0), (0, 0), 6.5),
                ("TOPPADDING", (0, 1), (0, 2), 0.5),
                ("BOTTOMPADDING", (0, 1), (0, 1), 1.5),
                ("BOTTOMPADDING", (0, 2), (0, 2), 5.5),
                ("TOPPADDING", (0, 3), (0, 3), 4.5),
                ("BOTTOMPADDING", (0, 3), (0, 3), 5.0),
            ]
        )
    )

    kpis = [
        (f"{years}+ YEARS", "Azure &amp; AWS Delivery", AZURE),
        ("35% FASTER", "Terraform IaC Deploys", TEAL),
        ("60% LESS", "GenAI Playbook Effort", colors.HexColor("#2563EB")),
        ("25% LOWER", "L3 Incident Resolution", colors.HexColor("#0369A1")),
        (f"{certs} VERIFIED", "FDE · GH-300 · TF 003", colors.HexColor("#0F766E")),
    ]
    col_w = CONTENT_WIDTH / len(kpis)
    kpi_cells = [
        [Paragraph(val, styles["kpi_val"]), Paragraph(lbl, styles["kpi_lbl"])]
        for val, lbl, _ in kpis
    ]
    kpi_grid = Table([kpi_cells], colWidths=[col_w] * len(kpis))
    grid_cmds = [
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
        ("BOX", (0, 0), (-1, -1), 0.6, BORDER_SOFT),
        ("INNERGRID", (0, 0), (-1, -1), 0.6, BORDER_SOFT),
        ("TOPPADDING", (0, 0), (-1, -1), 4.0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.0),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
    ]
    for idx, (_, _, top_col) in enumerate(kpis):
        grid_cmds.append(("LINEABOVE", (idx, 0), (idx, 0), 2.0, top_col))
    kpi_grid.setStyle(TableStyle(grid_cmds))

    return [banner, Spacer(1, 5.0), kpi_grid, Spacer(1, 2.0)]


def build_summary_card(text: str, styles: dict) -> Table:
    tbl = Table([[Paragraph(text, styles["summary_body"])]], colWidths=[CONTENT_WIDTH])
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), SURFACE_BLUE),
                ("LINEBEFORE", (0, 0), (0, -1), 2.5, AZURE),
                ("BOX", (0, 0), (-1, -1), 0.45, BORDER_SOFT),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 5.0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5.0),
            ]
        )
    )
    return tbl


def build_matrix_table(rows: list[tuple[str, str]], col1_w: float, styles: dict, *, is_cert: bool = False) -> Table:
    cat_style = styles["cert_tier"] if is_cert else styles["skill_cat"]
    val_style = styles["cert_val"] if is_cert else styles["skill_val"]
    table_rows = [[Paragraph(cat, cat_style), Paragraph(val, val_style)] for cat, val in rows]
    tbl = Table(table_rows, colWidths=[col1_w, CONTENT_WIDTH - col1_w])
    cmds = [
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BACKGROUND", (0, 0), (0, -1), SURFACE_ALT),
        ("BACKGROUND", (1, 0), (1, -1), colors.white),
        ("LINEBEFORE", (0, 0), (0, -1), 2.0, TEAL if is_cert else AZURE),
        ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
        ("INNERGRID", (0, 0), (-1, -1), 0.45, BORDER_SOFT),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 3.3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.3),
    ]
    tbl.setStyle(TableStyle(cmds))
    return tbl


def build_story(styles: dict) -> list:
    """Assemble the complete 2-page single-column executive ATS resume story."""
    metrics = load_resume_metrics()
    years = int(metrics.get("years_experience") or 8)
    certs = int(metrics.get("credentials_count") or 17)
    repos = int(metrics.get("public_repositories") or 55)
    orig = int(metrics.get("source_repositories") or 42)
    story = build_hero_banner(styles, metrics)

    # Page 1: Profile Summary, Core Competencies Matrix, and Work Experience
    summary_text = (
        "Results-driven DevOps Engineer, Technical Lead, and <b>Microsoft Certified Forward Deployed Engineer</b> "
        "(completed the <b>Microsoft Certified Forward Deployed Engineering Program</b> — one of <b>Wipro's first cohort</b>) "
        f"with <b>{years}+ years of experience</b> designing, automating, and managing cloud-agnostic solutions across <b>Azure and AWS</b>. "
        "Adept at building resilient CI/CD pipelines using <b>Azure DevOps, GitHub, and GitLab</b>, implementing Infrastructure as Code (IaC) with "
        "<b>Terraform and Ansible</b>, and orchestrating containerized workloads via <b>Docker and Kubernetes</b>. Skilled in monitoring via "
        "<b>Azure Monitor, App Insights, and CloudWatch</b>, scripting in <b>Bash, PowerShell, and Python</b>, and delivering embedded "
        "<b>Agentic AI / LangGraph / MCP</b> engineering—cutting deployment times by <b>35%</b>, reducing Level 3 incident resolution time by <b>25%</b>, "
        f"backed by <b>{certs} verified credentials</b> (including <b>GH-300: GitHub Copilot</b>) and <b>{repos} public GitHub repos ({orig} original)</b>."
    )
    story.extend(section_block("PROFILE SUMMARY", [build_summary_card(summary_text, styles)], styles))

    skills_rows = [
        ("Cloud & Virtualization", "Microsoft Azure (App Services, Data Factory, AKS, Key Vault) &middot; AWS &middot; Hybrid Cloud &middot; Linux &middot; Hyper-V &middot; VMware"),
        ("CI/CD & Source Control", "Azure DevOps (YAML &amp; Classic Pipelines, Repos, Deployment Slots, Agent Pools) &middot; GitHub &middot; GitLab CI/CD &middot; Jenkins &middot; Cobertura"),
        ("IaC & Config Mgmt", "Terraform (Modular IaC, State &amp; Drift Governance) &middot; Ansible (Enterprise Shared Roles &amp; Playbooks) &middot; Infrastructure Automation"),
        ("Containers & SRE", "Docker &middot; Kubernetes &middot; Azure Monitor &middot; App Insights &middot; AWS CloudWatch &middot; Grafana &middot; Datadog &middot; Load Balancing &middot; ITIL"),
        ("Scripting, AI & Data", "Bash &middot; PowerShell &middot; Python &middot; Node.js &middot; C# (.NET 8/9) &middot; LangGraph &middot; MCP &middot; GitHub Copilot (GH-300) &middot; MS SQL &middot; MySQL &middot; MongoDB &middot; Airflow"),
    ]
    story.extend(
        section_block(
            "KEY SKILLS & COMPETENCIES",
            [build_matrix_table(skills_rows, 1.55 * inch, styles)],
            styles,
        )
    )

    experience_blocks = [
        build_entry_block(
            "Technical Lead · Microsoft Certified Forward Deployed Engineer",
            "Wipro",
            "Aug 2025 – Present",
            [
                "Completed the <b>Microsoft Certified Forward Deployed Engineering Program</b> to become one of <b>Wipro's first Microsoft Certified Forward Deployed Engineers</b>, delivering embedded customer Azure, IaC, and Agentic AI / MCP architectures.",
                "Architected shared <b>Ansible roles</b> supporting multi-cloud environments (<b>AWS and Azure</b>), reducing configuration drift.",
                "Leveraged <b>Terraform</b> for multi-cloud infrastructure provisioning, accelerating deployments by <b>35%</b>.",
                "Automated multi-stage <b>GitLab CI/CD</b> pipelines for infrastructure validation and delivery, and enhanced an enterprise <b>GenAI-powered Ansible Generator</b> cutting manual scripting by <b>60%</b> and raising accuracy by <b>45%</b>.",
                "Managed <b>Level 3 escalations</b>, performing deep root cause analysis and reducing incident resolution times by <b>25%</b>.",
            ],
            styles,
            is_current=True,
        ),
        build_entry_block(
            "DevOps Engineer",
            "AAPC",
            "May 2021 – Aug 2025",
            [
                "Implemented CI/CD workflows via <b>Azure DevOps and GitHub</b>, significantly increasing deployment frequency and software reliability.",
                "Automated cloud provisioning and configuration management using <b>Terraform and Ansible</b> across <b>Azure and AWS</b>.",
                "Containerized enterprise applications using <b>Docker</b> and managed orchestrated deployments using <b>Kubernetes</b>.",
                "Developed automation tools in <b>Bash and PowerShell</b>, reducing manual operations.",
                "Implemented proactive monitoring and load-balancing strategies across <b>Linux</b>, virtualization, and database infrastructure.",
                "Collaborated with cross-functional engineering teams to optimize and standardize <b>SDLC automation</b>.",
            ],
            styles,
        ),
        build_entry_block(
            "Engineer",
            "Mindtree Limited",
            "Apr 2018 – May 2021",
            [
                "Executed <b>ITIL-based incident, change, and service management</b> across <b>Azure and AWS</b> environments, maintaining high SLAs.",
                "Delivered <b>Azure DevOps Engineering Operations</b>, supporting <b>ASI Azure projects</b> including <b>Data Bridge, Data Lab, and FMC</b>.",
                "Created operational automation scripts using <b>Python and Shell</b> to reduce repetitive operational toil.",
                "Managed data integration workflows and operational support across <b>MS SQL Server, MySQL, and MongoDB</b>.",
                "Analyzed performance bottlenecks and coordinated cross-functional efforts to resolve complex system issues.",
            ],
            styles,
        ),
    ]
    story.extend(section_block("WORK EXPERIENCE", experience_blocks, styles))

    # Clean intentional Page 2 break
    story.append(PageBreak())

    # Page 2: Projects (all 7 canonical + open-source), Certifications Tier Matrix (17), Internship & Education Card
    project_blocks = [
        build_entry_block(
            "Ansible Playbook Generator | US Bank",
            "GenAI & IaC",
            "18 Months",
            [
                "Led development and architectural enhancement of an AI-powered Ansible Playbook Generator using <b>Python, LangGraph, Node.js, and Generative AI</b> integrated with <b>GitLab CI/CD</b>—dynamically resolving dependencies, validations, and error handling.",
                "Cut manual scripting effort by <b>60%</b>, improved deployment accuracy by <b>45%</b>, and accelerated delivery timelines by <b>35%</b> through intelligent automation and compliance-driven recommendations.",
            ],
            styles,
            is_project=True,
            date_col_w=0.95 * inch,
        ),
        build_entry_block(
            "Ansible Automation Team | US Bank",
            "Platform Engineering",
            "20 Months",
            [
                "Designed and implemented a centralized <b>Ansible shared-role repository</b> standardized across engineering teams for provisioning, patching, configuration, and deployment with <b>GitLab CI/CD</b>, reducing manual effort by <b>40%</b> and speeding deployments by <b>35%</b>.",
            ],
            styles,
            is_project=True,
            date_col_w=0.95 * inch,
        ),
        build_entry_block(
            "Novel Approaches for Data Transmission in Financial Institutions",
            "Data & Cloud",
            "24 Months",
            [
                "Designed a cloud-native financial data transmission framework built with <b>Apache Airflow</b> and <b>Azure Data Factory</b>, automating scheduling, validation, dependency management, and monitoring for scalable enterprise workflows.",
            ],
            styles,
            is_project=True,
            date_col_w=0.95 * inch,
        ),
        build_entry_block(
            "ASI-CSP Azure T&M / ASI Data Bridge T&M / Azure Data Lab Support FMC",
            "",
            "23 Months · Aberdeen Standard",
            [
                "Delivered cloud operations for <b>Aberdeen Standard Investments'</b> Central Services Platform spanning Azure services, <b>MS SQL Server</b>, and <b>Azure DevOps</b>; conducted application health assessments across <b>24+ applications</b> to mitigate operational risk.",
            ],
            styles,
            is_project=True,
            date_col_w=1.80 * inch,
        ),
        build_entry_block(
            "Implementing DevOps Pipelines on Azure DevOps for Java and Python Repositories",
            "",
            "2 Months · Azure DevOps",
            [
                "Designed and built Classic Release and YAML CI/CD pipelines via <b>Azure Repos</b> deploying Java and Python apps to <b>Azure App Services</b> with <b>deployment slots</b>, Microsoft-hosted, and self-hosted <b>agent pools</b>.",
            ],
            styles,
            is_project=True,
            date_col_w=1.60 * inch,
        ),
        build_entry_block(
            "CI/CD Automation for PHP Web Application Using Jenkins and Docker",
            "",
            "1 Month · Jenkins & Docker",
            [
                "Integrated <b>Jenkins</b> with GitHub for automated commit-triggered builds, unit tests, code coverage tracking via <b>Cobertura</b>, and containerized PHP deployments using <b>Docker</b>.",
            ],
            styles,
            is_project=True,
            date_col_w=1.65 * inch,
        ),
        build_entry_block(
            "MS VSO Engineering Operations",
            "Microsoft",
            "10 Months",
            [
                "Delivered <b>24x7 operational support</b> for Visual Studio Team Services / Azure DevOps (VSTS/VSO), leading critical incident bridge calls, Root Cause Analysis (RCA), problem management, and post-incident reviews.",
            ],
            styles,
            is_project=True,
            date_col_w=0.95 * inch,
        ),
        build_entry_block(
            f'Selected Open-Source &amp; FDE Blueprints ({link_html("https://github.com/Shubhankart101", "github.com/Shubhankart101")})',
            "",
            "Open Source",
            [
                f'{link_html("https://github.com/Shubhankart101/msfde-uc004-healthcare-lab", "msfde-uc004-healthcare-lab")}, {link_html("https://github.com/Shubhankart101/msfde-uc007-fs-lab", "msfde-uc007-fs-lab")} (Microsoft FDE blueprints); '
                f'{link_html("https://github.com/Shubhankart101/production-rag-qa", "production-rag-qa")}, {link_html("https://github.com/Shubhankart101/DiscoverAndUseLocalMCP", "DiscoverAndUseLocalMCP")} (LangGraph RAG &amp; MCP); '
                f'{link_html("https://github.com/Shubhankart101/DevTrack", "DevTrack")}, {link_html("https://github.com/Shubhankart101/SubLedger", "SubLedger")}, {link_html("https://github.com/Shubhankart101/WEB_API_L3", "WEB_API_L1–L3")}, {link_html("https://github.com/Shubhankart101/India-s-Journey", "India-s-Journey")}, &amp; {link_html("https://github.com/Shubhankart101/Shubhankart101", "Shubhankart101")}.',
            ],
            styles,
            is_project=True,
            date_col_w=0.95 * inch,
        ),
    ]
    story.extend(section_block("PROJECTS", project_blocks, styles))

    cert_rows = [
        (
            "FDE & Specialist",
            "<b>Microsoft Certified Forward Deployed Engineer</b> (Wipro First Cohort &middot; FDE Program) &middot; "
            "<b>Microsoft Certified: GitHub Copilot (GH-300)</b> (Aug 2028) &middot; <b>HashiCorp Certified: Terraform Associate (003)</b> (2028)",
        ),
        (
            "Expert & Architect (2028)",
            "DevOps Engineer Expert &middot; Azure Solutions Architect Expert &middot; Agentic AI Business Solutions Architect",
        ),
        (
            "Role Associate (2028)",
            "Azure Administrator Associate &middot; Azure AI Apps and Agents Developer Associate &middot; Machine Learning Operations Engineer Associate",
        ),
        (
            "Fundamentals & Core (8)",
            "Azure Fundamentals &middot; Azure Data Fundamentals &middot; Azure AI Fundamentals &middot; Power Platform Fundamentals &middot; "
            "Security, Compliance, and Identity Fundamentals &middot; Python For Everybody &middot; GSM and Telecommunications &middot; GSM and Communications",
        ),
    ]
    story.extend(
        section_block(
            f"CERTIFICATIONS ({certs} VERIFIED)",
            [build_matrix_table(cert_rows, 1.55 * inch, styles, is_cert=True)],
            styles,
        )
    )

    edu_rows = [
        (
            "Airtel Internship (3m)",
            "<b>GSM and Communication, Airtel</b> <i>(Airtel MSC Vikaspuri, New Delhi &amp; UP East, Lucknow)</i>: "
            "Monitored 3G UMTS FDD radio KPIs (Throughput, BBH, NBH, Ec/Io Ratio, RSCP, RSSI) and evaluated data-mining classifiers on an IDS dataset.",
        ),
        (
            "Higher Education",
            "<b>M.A | Political Science</b> — Indira Gandhi National Open University (IGNOU), Delhi <i>(2025 &middot; 61%)</i> &nbsp;|&nbsp; "
            "<b>B.Tech / B.E. | Electronics</b> — University of Petroleum and Energy Studies (UPES), Dehradun <i>(2017 &middot; Pass)</i>",
        ),
        (
            "School, Lang & Hobbies",
            "<b>12th (CBSE, English):</b> 82% (2013) &nbsp;|&nbsp; <b>10th (CBSE, English):</b> 82% (2011) &nbsp;|&nbsp; "
            "<b>Languages:</b> English, Hindi &nbsp;|&nbsp; <b>Hobbies:</b> Reading Technical Books, Horology, Motorcycle Restoration",
        ),
    ]
    story.extend(
        section_block(
            "INTERNSHIP, EDUCATION & ADDITIONAL INFORMATION",
            [build_matrix_table(edu_rows, 1.55 * inch, styles)],
            styles,
        )
    )

    return story


def generate_pdf(output_path: Path) -> dict:
    """Build the 2-page executive ATS PDF resume at output_path and return page count & fill metrics."""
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
