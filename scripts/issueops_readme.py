"""Interactive GitHub IssueOps automation for README Guestbook & Portfolio Concierge."""

from __future__ import annotations

import html
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
README_PATH = ROOT / "README.md"
PROJECTS_PATH = ROOT / "portfolio-website" / "frontend" / "public" / "projects.json"

GUESTBOOK_START = "<!-- GUESTBOOK_START -->"
GUESTBOOK_END = "<!-- GUESTBOOK_END -->"
POLL_START = "<!-- POLL_START -->"
POLL_END = "<!-- POLL_END -->"
MAX_GUESTBOOK_ROWS = 12

POLL_OPTIONS = [
    "LangGraph Multi-Agent Evals",
    "Azure OpenAI + Terraform Kit",
    "Zero-Downtime AKS Blue/Green",
    "MCP Security & Policy Server",
]

TOPIC_HINTS = {
    "terraform": ("Terraform & IaC", ["terraform", "iac", "hcl", "ansible", "azure"]),
    "kubernetes": ("Kubernetes & Containers", ["kubernetes", "k8s", "docker", "aks", "container"]),
    "rag": ("Agentic AI & RAG", ["rag", "langgraph", "langchain", "retrieval", "llm", "agent"]),
    "mcp": ("Model Context Protocol (MCP)", ["mcp", "tool", "fastmcp", "stdio"]),
    "dotnet": (".NET & Clean Architecture", [".net", "c#", "asp.net", "web_api", "ef core"]),
    "django": ("Python, Django & FastAPI", ["django", "fastapi", "python", "drf"]),
}


def sanitize_cell(text: str, limit: int = 160) -> str:
    """Escape HTML, neutralize mentions/links/newlines, and bound cell length for Markdown tables."""
    cleaned = re.sub(r"[\r\n\t]+", " ", str(text or "")).strip()
    cleaned = re.sub(r"https?://\S+", "(link)", cleaned)
    cleaned = cleaned.replace("@", "")
    cleaned = re.sub(r"[|`*_<>\\\[\]]", "", cleaned)
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip()
    if len(cleaned) > limit:
        cleaned = cleaned[: limit - 3].rstrip() + "..."
    return html.escape(cleaned, quote=True)


def parse_form_fields(body: str) -> dict[str, str]:
    """Parse GitHub Issue Form markdown headings (`### Label`) or `**Key:** val` lines."""
    fields: dict[str, str] = {}
    current_key = None
    buffer: list[str] = []

    for line in (body or "").splitlines():
        heading = re.match(r"^###\s+(.+?)\s*$", line)
        if heading:
            if current_key is not None:
                fields[current_key] = "\n".join(buffer).strip()
            current_key = heading.group(1).strip().lower()
            buffer = []
            continue

        bold_kv = re.match(r"^\*\*(.+?):\*\*\s*(.*)$", line)
        if bold_kv and current_key is None:
            key = bold_kv.group(1).strip().lower()
            fields[key] = bold_kv.group(2).strip()
            continue

        if current_key is not None:
            buffer.append(line)

    if current_key is not None:
        fields[current_key] = "\n".join(buffer).strip()

    return {k: v for k, v in fields.items() if v and v != "_No response_"}


def build_guestbook_row(
    author: str,
    body: str,
    created_date: str | None = None,
) -> tuple[str, str]:
    """Build a sanitized Markdown guestbook table row and friendly confirmation reply."""
    safe_user = sanitize_cell(author, limit=32) or "visitor"
    fields = parse_form_fields(body)

    tag_raw = (
        fields.get("role or tag")
        or fields.get("where from")
        or fields.get("role")
        or "Visitor"
    )
    msg_raw = (
        fields.get("message")
        or fields.get("guestbook note")
        or fields.get("note")
        or body
    )
    fav_raw = fields.get("favorite project here") or fields.get("favorite project") or ""

    safe_tag = sanitize_cell(tag_raw, limit=24) or "Visitor"
    safe_msg = sanitize_cell(msg_raw, limit=140)
    if not safe_msg:
        safe_msg = "Dropped by to say hello!"
    if fav_raw:
        safe_fav = sanitize_cell(fav_raw, limit=32)
        if safe_fav:
            safe_msg = f"{safe_msg} (Fav: {safe_fav})"

    date_str = created_date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    row = f"| [@{safe_user}](https://github.com/{safe_user}) | `{safe_tag}` | {safe_msg} | {date_str} |"
    reply = (
        f"Thanks for signing the README Guestbook, @{safe_user}! "
        "Your signature has been added to the **Visitor Wall** on `README.md`."
    )
    return row, reply


def update_guestbook_markdown(content: str, new_row: str, max_rows: int = MAX_GUESTBOOK_ROWS) -> str:
    """Insert a new guestbook table row directly under the header inside GUESTBOOK markers."""
    if GUESTBOOK_START not in content or GUESTBOOK_END not in content:
        raise ValueError("Missing GUESTBOOK markers in README.")

    start_idx = content.index(GUESTBOOK_START) + len(GUESTBOOK_START)
    end_idx = content.index(GUESTBOOK_END)
    block = content[start_idx:end_idx]

    existing_rows = [
        line
        for line in block.splitlines()
        if line.startswith("| ") and not line.startswith("| Visitor |") and not line.startswith("| :--")
    ]
    rows = [new_row, *existing_rows][:max_rows]
    table = "\n".join(
        [
            "",
            "| Visitor | Tag | Message | Date |",
            "| :-- | :-- | :-- | :-- |",
            *rows,
            "",
        ]
    )
    return content[:start_idx] + table + content[end_idx:]


def parse_poll_choice(title: str, body: str) -> str:
    """Resolve a poll vote choice from Issue Form fields or issue title."""
    fields = parse_form_fields(body)
    candidate = (fields.get("vote choice") or fields.get("option") or title or "").lower()
    for option in POLL_OPTIONS:
        if option.lower() in candidate or any(tok in candidate for tok in option.lower().split() if len(tok) > 3):
            return option
    return POLL_OPTIONS[0]


def render_poll_bar(count: int, total: int, width: int = 16) -> str:
    pct = int(round((count / total) * 100)) if total > 0 else 0
    filled = int(round((count / total) * width)) if total > 0 else 0
    return f"`{'█' * filled}{'░' * (width - filled)}` **{pct}%** ({count})"


def update_poll_markdown(content: str, choice: str) -> tuple[str, str]:
    """Increment the chosen option inside POLL markers and redraw live tally bars."""
    if POLL_START not in content or POLL_END not in content:
        raise ValueError("Missing POLL markers in README.")

    start_idx = content.index(POLL_START) + len(POLL_START)
    end_idx = content.index(POLL_END)
    block = content[start_idx:end_idx]

    counts = {opt: 0 for opt in POLL_OPTIONS}
    for line in block.splitlines():
        for opt in POLL_OPTIONS:
            if f"| **{opt}**" in line:
                match = re.search(r"\((\d+)\)\s*\|", line)
                if match:
                    counts[opt] = int(match.group(1))

    if choice in counts:
        counts[choice] += 1

    total = sum(counts.values())
    rows = [
        "",
        "| Topic Deep-Dive | Live Votes | Vote Link |",
        "| :-- | :-- | :-- |",
    ]
    for opt in POLL_OPTIONS:
        encoded = opt.replace(" ", "+").replace("/", "%2F")
        link = f"[➕ Vote](https://github.com/Shubhankart101/Shubhankart101/issues/new?template=poll-vote.yml&title=Vote%3A+{encoded})"
        rows.append(f"| **{opt}** | {render_poll_bar(counts[opt], total)} | {link} |")
    rows.extend(["", f"<sub>Total community votes recorded: **{total}** · powered by IssueOps</sub>", ""])

    reply = f"Vote recorded for **{choice}**! Updated poll tally on `README.md` (`{counts[choice]}` votes, `{total}` total)."
    return content[:start_idx] + "\n".join(rows) + content[end_idx:], reply


def answer_concierge_issue(title: str, body: str, projects: list[dict] | None = None) -> str:
    """Generate a helpful, markdown-safe concierge response from repo & catalog metadata."""
    catalog = projects if projects is not None else _load_projects()
    combined = f"{title} {body}".lower()
    terms = set(re.findall(r"[a-z0-9#.+-]{2,}", combined))

    matched_topics = [
        heading
        for _, (heading, kws) in TOPIC_HINTS.items()
        if any(kw in combined for kw in kws)
    ]

    scored = []
    for project in catalog:
        haystack = " ".join(
            [
                project.get("title", ""),
                project.get("category", ""),
                project.get("summary", ""),
                " ".join(project.get("stack") or []),
            ]
        ).lower()
        hits = sum(1 for term in terms if term in haystack)
        if hits:
            scored.append((hits, project))
    scored.sort(key=lambda item: (-item[0], item[1].get("title", "")))
    top_matches = [item[1] for item in scored[:4]]

    lines = [
        "### Portfolio Concierge Auto-Response",
        "",
    ]
    if matched_topics:
        lines.append(f"**Matched Focus Areas:** {', '.join(matched_topics)}")
        lines.append("")

    if top_matches:
        lines.append("**Top Matching Repositories:**")
        for proj in top_matches:
            slug = proj.get("slug", "")
            summary = proj.get("summary", "")
            url = proj.get("repo_url", f"https://github.com/Shubhankart101/{slug}")
            lines.append(f"- [**{proj.get('title', slug)}**]({url}) — {summary} (`gh repo clone Shubhankart101/{slug}`)")
        lines.append("")
    else:
        lines.extend(
            [
                "**Key Highlights:** Microsoft Certified Forward Deployed Engineer (Wipro pioneer cohort), GH-300 GitHub Copilot, 8+ yrs across Azure, Terraform (`35%` faster deploys), Ansible (`60%` less manual scripting), Kubernetes, Agentic RAG / MCP, Python (Django/FastAPI), and .NET.",
                "",
            ]
        )

    lines.extend(
        [
            "Want to explore interactively? Open the **Live 3D Desk & MacTerminal** (`ask \"...\"`) at https://mango-grass-0add8fa00.8.azurestaticapps.net/ or inspect the **Architecture Map** at https://mango-grass-0add8fa00.8.azurestaticapps.net/?classic=1#architecture.",
        ]
    )
    return "\n".join(lines)


def _load_projects() -> list[dict]:
    if not PROJECTS_PATH.exists():
        return []
    return json.loads(PROJECTS_PATH.read_text(encoding="utf-8"))
