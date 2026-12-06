"""Generate self-hosted Anurag-Hazra-style GitHub profile SVG cards."""

from collections import defaultdict
from datetime import datetime, timezone
from html import escape
import json
from pathlib import Path
import textwrap
import urllib.error
import urllib.request


GRAPHQL_URL = "https://api.github.com/graphql"
DEFAULT_EXCLUDED_LANGUAGE_REPOS = frozenset({"Python_DSA"})

PINNED_REPOSITORIES = [
    ("production-rag-qa", "pin-production-rag-qa.svg"),
    ("DevTrack", "pin-devtrack.svg"),
    ("LLM-PoweredFileSystemAssistant", "pin-llm-filesystem-assistant.svg"),
    ("DiscoverAndUseLocalMCP", "pin-discover-local-mcp.svg"),
    ("India-s-Journey", "pin-indias-journey.svg"),
    ("WEB_API_L1", "pin-web-api-l1.svg"),
]

LANGUAGE_COLORS = {
    "Python": "#3572A5",
    "JavaScript": "#f1e05a",
    "TypeScript": "#3178c6",
    "CSS": "#663399",
    "C#": "#7355dd",
    "HCL": "#844FBA",
    "Jupyter Notebook": "#DA5B0B",
    "PowerShell": "#012456",
    "Shell": "#89e051",
    "HTML": "#e34c26",
    "Dockerfile": "#384d54",
    "Other": "#8b949e",
}

GRAPHQL_QUERY = """
query($login: String!, $cursor: String) {
  user(login: $login) {
    repositories(
      first: 100
      after: $cursor
      privacy: PUBLIC
      isFork: false
      orderBy: {field: PUSHED_AT, direction: DESC}
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        description
        stargazerCount
        forkCount
        licenseInfo {
          spdxId
        }
        primaryLanguage {
          name
          color
        }
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    pullRequests {
      totalCount
    }
    issues {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
          }
        }
      }
    }
  }
}
""".strip()


def _graphql_request(query, variables, token):
    payload = json.dumps({"query": query, "variables": variables}).encode("utf-8")
    headers = {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "User-Agent": "Shubhankart101-portfolio-stats",
    }
    request = urllib.request.Request(GRAPHQL_URL, data=payload, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            result = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"GitHub GraphQL request failed ({error.code}): {body}") from error
    except urllib.error.URLError as error:
        raise RuntimeError(f"Could not reach GitHub GraphQL API: {error.reason}") from error

    if result.get("errors"):
        messages = "; ".join(err.get("message", "Unknown GraphQL error") for err in result["errors"])
        raise RuntimeError(f"GitHub GraphQL error: {messages}")
    return result["data"]


def fetch_github_insights(username, token, excluded_language_repos=None):
    """Fetch commit counts, PRs, repo metadata, and byte-weighted language totals."""
    if not token:
        raise ValueError("A GitHub token is required to query GraphQL insights.")

    excluded = set(excluded_language_repos or DEFAULT_EXCLUDED_LANGUAGE_REPOS)
    cursor = None
    user_meta = None
    repo_nodes = []

    while True:
        data = _graphql_request(GRAPHQL_QUERY, {"login": username, "cursor": cursor}, token)
        user = data.get("user")
        if not user:
            raise RuntimeError(f"GitHub user {username!r} was not found in GraphQL response.")
        if user_meta is None:
            user_meta = user
        repositories_block = user["repositories"]
        repo_nodes.extend(repositories_block.get("nodes") or [])
        page_info = repositories_block.get("pageInfo") or {}
        if not page_info.get("hasNextPage"):
            break
        cursor = page_info.get("endCursor")

    language_bytes = defaultdict(int)
    language_colors = dict(LANGUAGE_COLORS)
    repo_details = {}
    total_stars = 0
    total_forks = 0

    for node in repo_nodes:
        name = node["name"]
        stars = int(node.get("stargazerCount") or 0)
        forks = int(node.get("forkCount") or 0)
        total_stars += stars
        total_forks += forks

        primary = node.get("primaryLanguage") or {}
        primary_name = primary.get("name") or "Other"
        primary_color = primary.get("color") or language_colors.get(primary_name, "#8b949e")
        license_info = node.get("licenseInfo") or {}

        repo_details[name] = {
            "name": name,
            "description": (node.get("description") or "").strip(),
            "stars": stars,
            "forks": forks,
            "language": primary_name,
            "languageColor": primary_color,
            "license": license_info.get("spdxId") or "",
        }

        if name in excluded:
            continue

        for edge in (node.get("languages") or {}).get("edges") or []:
            lang_node = edge.get("node") or {}
            lang_name = lang_node.get("name")
            if not lang_name:
                continue
            language_bytes[lang_name] += int(edge.get("size") or 0)
            if lang_node.get("color"):
                language_colors[lang_name] = lang_node["color"]

    contributions = user_meta.get("contributionsCollection") or {}
    calendar = contributions.get("contributionCalendar") or {}
    sorted_languages = [
        {
            "name": lang_name,
            "bytes": byte_count,
            "color": language_colors.get(lang_name, "#8b949e"),
        }
        for lang_name, byte_count in sorted(
            language_bytes.items(), key=lambda item: (-item[1], item[0].casefold())
        )
        if byte_count > 0
    ]

    return {
        "sourceRepos": int((user_meta.get("repositories") or {}).get("totalCount") or len(repo_nodes)),
        "stars": total_stars,
        "forks": total_forks,
        "commitsThisYear": int(contributions.get("totalCommitContributions") or 0)
        + int(contributions.get("restrictedContributionsCount") or 0),
        "contributionsLastYear": int(calendar.get("totalContributions") or 0),
        "calendarWeeks": [
            [int(day.get("contributionCount") or 0) for day in (week.get("contributionDays") or [])]
            for week in (calendar.get("weeks") or [])[-26:]
        ],
        "pullRequests": int((user_meta.get("pullRequests") or {}).get("totalCount") or 0),
        "issues": int((user_meta.get("issues") or {}).get("totalCount") or 0),
        "languages": sorted_languages,
        "repoDetails": repo_details,
    }


def load_project_descriptions(projects_json_path):
    """Load fallback summaries/descriptions from projects.json when present."""
    path = Path(projects_json_path)
    if not path.is_file():
        return {}
    try:
        items = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    if not isinstance(items, list):
        return {}
    descriptions = {}
    for item in items:
        slug = item.get("slug") or item.get("title")
        text = (item.get("description") or item.get("summary") or "").strip()
        if slug and text:
            descriptions[slug] = text
    return descriptions


def render_stats_card(insights, public_repos_count, display_name="Shubhankar Thapliyal", year=None):
    """Render an Anurag-Hazra-inspired GitHub Stats SVG card."""
    current_year = year or datetime.now(timezone.utc).year
    contributions = int(insights.get("contributionsLastYear") or 0)
    commits = int(insights.get("commitsThisYear") or 0)
    source_repos = int(insights.get("sourceRepos") or public_repos_count)
    prs = int(insights.get("pullRequests") or 0)
    stars = int(insights.get("stars") or 0)

    ring_radius = 40
    circumference = 2 * 3.141592653589793 * ring_radius
    fill_ratio = min(0.92, max(0.18, contributions / 500.0))
    dash_offset = circumference * (1.0 - fill_ratio)

    rows = [
        (
            "Public Repositories:",
            f"{public_repos_count} ({source_repos} original)",
            "M2 2.5A2.5 2.5 0 014.5 0h8.75a.75.75 0 01.75.75v12.5a.75.75 0 01-.75.75h-2.5a.75.75 0 110-1.5h1.75v-2h-8a1 1 0 00-.714 1.7.75.75 0 01-1.072 1.05A2.495 2.495 0 012 11.5v-9zm10.5-1V9h-8c-.356 0-.694.074-1 .208V2.5a1 1 0 011-1h8z",
        ),
        (
            f"Total Commits ({current_year}):",
            f"{commits:,}",
            "M10.5 7.75a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zm1.43.75a4.002 4.002 0 01-7.86 0H.75a.75.75 0 110-1.5h3.32a4.001 4.001 0 017.86 0h3.32a.75.75 0 110 1.5h-3.32z",
        ),
        (
            "Contributions (12 mo):",
            f"{contributions:,}",
            "M8 16a2 2 0 001.985-1.75c.017-.137-.097-.25-.235-.25h-3.5c-.138 0-.252.113-.235.25A2 2 0 008 16zM3 5a5 5 0 0110 0v2.947c0 .05.015.098.042.139l1.703 2.555A1.518 1.518 0 0113.482 13H2.518a1.518 1.518 0 01-1.263-2.36l1.703-2.554A.25.25 0 003 7.947V5z",
        ),
        (
            "Total Pull Requests:",
            f"{prs:,}",
            "M7.177 3.073L9.573.677A.25.25 0 0110 .854v4.792a.25.25 0 01-.427.177L7.177 3.427a.25.25 0 010-.354zM3.75 2.5a.75.75 0 100 1.5.75.75 0 000-1.5zm-2.25.75a2.25 2.25 0 113 2.122v5.256a2.251 2.251 0 11-1.5 0V5.372A2.25 2.25 0 011.5 3.25zM11 2.5h-1V4h1a1 1 0 011 1v5.628a2.251 2.251 0 101.5 0V5A2.5 2.5 0 0011 2.5zm1 10.25a.75.75 0 111.5 0 .75.75 0 01-1.5 0zM3.75 12a.75.75 0 100 1.5.75.75 0 000-1.5z",
        ),
        (
            "Total Stars Earned:",
            f"{stars:,}",
            "M8 .25a.75.75 0 01.673.418l1.882 3.815 4.21.612a.75.75 0 01.416 1.279l-3.046 2.97.719 4.192a.75.75 0 01-1.088.791L8 12.347l-3.766 1.98a.75.75 0 01-1.088-.79l.72-4.194L.818 6.374a.75.75 0 01.416-1.28l4.21-.611L7.327.668A.75.75 0 018 .25z",
        ),
    ]

    row_markup = []
    for index, (label, value, icon_path) in enumerate(rows):
        y_offset = index * 25
        row_markup.append(
            f'<g transform="translate(25, {y_offset})">'
            f'<svg class="icon" viewBox="0 0 16 16" width="16" height="16">'
            f'<path fill-rule="evenodd" d="{icon_path}"/>'
            f"</svg>"
            f'<text class="stat" x="25" y="12.5">{escape(label)}</text>'
            f'<text class="stat value" x="205" y="12.5">{escape(value)}</text>'
            f"</g>"
        )

    title_text = escape(f"{display_name}'s GitHub Stats")
    desc_text = escape(
        f"Public Repositories: {public_repos_count}, Commits ({current_year}): {commits}, "
        f"Contributions (12 mo): {contributions}, PRs: {prs}, Stars: {stars}"
    )

    return f"""<svg width="495" height="195" viewBox="0 0 495 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="stats-title stats-desc">
  <title id="stats-title">{title_text}</title>
  <desc id="stats-desc">{desc_text}</desc>
  <style>
    .header {{ font: 600 17px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #63b3ed; }}
    .stat {{ font: 600 13px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #c9d1d9; }}
    .value {{ font-weight: 700; fill: #f0f6fc; }}
    .icon {{ fill: #3fb950; }}
    .ring-rim {{ stroke: #63b3ed; fill: none; stroke-width: 6; opacity: 0.2; }}
    .ring-fill {{ stroke: #63b3ed; fill: none; stroke-width: 6; stroke-linecap: round; stroke-dasharray: {circumference:.2f}; stroke-dashoffset: {dash_offset:.2f}; transform: rotate(-90deg); transform-origin: 0px 0px; }}
    .ring-num {{ font: 700 22px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #f0f6fc; }}
    .ring-label {{ font: 600 9.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #8b949e; letter-spacing: 0.8px; }}
  </style>
  <rect x="0.5" y="0.5" rx="10" width="494" height="194" fill="#0d1117" stroke="#30363d"/>
  <g transform="translate(25, 34)">
    <text x="0" y="0" class="header">{title_text}</text>
  </g>
  <g transform="translate(0, 56)">
    {''.join(row_markup)}
    <g transform="translate(425, 56)">
      <circle class="ring-rim" cx="0" cy="0" r="{ring_radius}"/>
      <circle class="ring-fill" cx="0" cy="0" r="{ring_radius}"/>
      <text class="ring-num" x="0" y="-2" text-anchor="middle" dominant-baseline="central">{contributions:,}</text>
      <text class="ring-label" x="0" y="18" text-anchor="middle">12 MO</text>
    </g>
  </g>
</svg>
"""


def render_top_languages_card(languages, limit=6):
    """Render an Anurag-Hazra-style compact Top Languages SVG card."""
    top = list(languages[:limit])
    total_bytes = sum(item["bytes"] for item in top) or 1

    bar_width = 445.0
    bar_x = 0.0
    bar_segments = []
    for item in top:
        ratio = item["bytes"] / total_bytes
        seg_width = max(2.0, ratio * bar_width)
        bar_segments.append(
            f'<rect x="{bar_x:.2f}" y="0" width="{seg_width:.2f}" height="8" fill="{escape(item["color"])}"/>'
        )
        bar_x += seg_width

    left_col = []
    right_col = []
    for index, item in enumerate(top):
        pct = (item["bytes"] / total_bytes) * 100.0
        col = index // 3
        row = index % 3
        y_pos = row * 28
        label = f"{item['name']} {pct:.2f}%"
        snippet = (
            f'<g transform="translate(0, {y_pos})">'
            f'<circle cx="5" cy="6" r="5" fill="{escape(item["color"])}"/>'
            f'<text x="16" y="10" class="lang-name">{escape(label)}</text>'
            f"</g>"
        )
        if col == 0:
            left_col.append(snippet)
        else:
            right_col.append(snippet)

    desc_summary = ", ".join(
        f"{item['name']} {(item['bytes'] / total_bytes) * 100:.1f}%" for item in top
    )

    return f"""<svg width="495" height="195" viewBox="0 0 495 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="langs-title langs-desc">
  <title id="langs-title">Most Used Languages</title>
  <desc id="langs-desc">{escape(desc_summary)}</desc>
  <style>
    .header {{ font: 600 17px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #63b3ed; }}
    .lang-name {{ font: 500 12.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #c9d1d9; }}
  </style>
  <defs>
    <clipPath id="progress-clip">
      <rect x="0" y="0" width="445" height="8" rx="4"/>
    </clipPath>
  </defs>
  <rect x="0.5" y="0.5" rx="10" width="494" height="194" fill="#0d1117" stroke="#30363d"/>
  <g transform="translate(25, 34)">
    <text x="0" y="0" class="header">Most Used Languages</text>
  </g>
  <g transform="translate(25, 58)">
    <rect x="0" y="0" width="445" height="8" rx="4" fill="#21262d"/>
    <g clip-path="url(#progress-clip)">
      {''.join(bar_segments)}
    </g>
    <g transform="translate(0, 28)">
      <g transform="translate(0, 0)">{''.join(left_col)}</g>
      <g transform="translate(225, 0)">{''.join(right_col)}</g>
    </g>
  </g>
</svg>
"""


def _wrap_description(text, width=56, max_lines=2):
    cleaned = " ".join((text or "No description provided.").split())
    lines = textwrap.wrap(cleaned, width=width)
    if not lines:
        return ["No description provided."]
    if len(lines) > max_lines:
        kept = lines[:max_lines]
        kept[-1] = kept[-1][: max(0, width - 3)].rstrip() + "..."
        return kept
    return lines


def render_pinned_repo_card(
    repo_name,
    description,
    language,
    language_color="#3572A5",
    stars=0,
    forks=0,
    license_name="MIT",
):
    """Render an Anurag-Hazra-inspired pinned repository SVG card."""
    lines = _wrap_description(description, width=56, max_lines=2)
    tspans = []
    for idx, line in enumerate(lines):
        dy = "0" if idx == 0 else "1.35em"
        tspans.append(f'<tspan x="24" dy="{dy}">{escape(line)}</tspan>')

    title_text = escape(repo_name)
    lang_text = escape(language or "Other")
    license_badge = ""
    if license_name:
        license_badge = (
            f'<g transform="translate(260, 0)">'
            f'<text x="0" y="0" class="meta">⚖ {escape(license_name)}</text>'
            f"</g>"
        )

    return f"""<svg width="420" height="140" viewBox="0 0 420 140" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="pin-title-{title_text} pin-desc-{title_text}">
  <title id="pin-title-{title_text}">{title_text}</title>
  <desc id="pin-desc-{title_text}">{escape(' '.join(lines))}</desc>
  <style>
    .repo-title {{ font: 600 16px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #63b3ed; }}
    .desc {{ font: 400 12.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #9da7b3; }}
    .meta {{ font: 500 11.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #8b949e; }}
    .pill {{ font: 600 10.5px 'Segoe UI', -apple-system, BlinkMacSystemFont, Ubuntu, sans-serif; fill: #8b949e; }}
  </style>
  <rect x="0.5" y="0.5" rx="10" width="419" height="139" fill="#0d1117" stroke="#30363d"/>
  <g transform="translate(24, 30)">
    <svg x="0" y="-13" width="16" height="16" viewBox="0 0 16 16" fill="#8b949e">
      <path fill-rule="evenodd" d="M2 2.5A2.5 2.5 0 014.5 0h8.75a.75.75 0 01.75.75v12.5a.75.75 0 01-.75.75h-2.5a.75.75 0 110-1.5h1.75v-2h-8a1 1 0 00-.714 1.7.75.75 0 01-1.072 1.05A2.495 2.495 0 012 11.5v-9zm10.5-1V9h-8c-.356 0-.694.074-1 .208V2.5a1 1 0 011-1h8zM5 12.25v3.25a.25.25 0 00.4.2l1.45-1.087a.25.25 0 01.3 0L8.6 15.7a.25.25 0 00.4-.2v-3.25a.25.25 0 00-.25-.25h-3.5a.25.25 0 00-.25.25z"/>
    </svg>
    <text x="24" y="0" class="repo-title">{title_text}</text>
    <g transform="translate(324, -14)">
      <rect x="0" y="0" width="48" height="20" rx="10" fill="#161b22" stroke="#30363d"/>
      <text x="24" y="13.5" text-anchor="middle" class="pill">Public</text>
    </g>
  </g>
  <text x="24" y="60" class="desc">{''.join(tspans)}</text>
  <g transform="translate(24, 114)">
    <circle cx="5" cy="-4" r="5" fill="{escape(language_color or '#8b949e')}"/>
    <text x="16" y="0" class="meta">{lang_text}</text>
    <g transform="translate(118, 0)">
      <svg x="0" y="-11" width="14" height="14" viewBox="0 0 16 16" fill="#8b949e">
        <path fill-rule="evenodd" d="M8 .25a.75.75 0 01.673.418l1.882 3.815 4.21.612a.75.75 0 01.416 1.279l-3.046 2.97.719 4.192a.75.75 0 01-1.088.791L8 12.347l-3.766 1.98a.75.75 0 01-1.088-.79l.72-4.194L.818 6.374a.75.75 0 01.416-1.28l4.21-.611L7.327.668A.75.75 0 018 .25z"/>
      </svg>
      <text x="18" y="0" class="meta">{int(stars)}</text>
    </g>
    <g transform="translate(178, 0)">
      <svg x="0" y="-11" width="14" height="14" viewBox="0 0 16 16" fill="#8b949e">
        <path fill-rule="evenodd" d="M5 3.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm0 2.122a2.25 2.25 0 10-1.5 0v.878A2.25 2.25 0 005.75 8.5h1.5v2.128a2.251 2.251 0 101.5 0V8.5h1.5a2.25 2.25 0 002.25-2.25v-.878a2.25 2.25 0 10-1.5 0v.878a.75.75 0 01-.75.75h-4.5A.75.75 0 015 6.25v-.878zm3.75 7.378a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm3-8.75a.75.75 0 100-1.5.75.75 0 000 1.5z"/>
      </svg>
      <text x="18" y="0" class="meta">{int(forks)}</text>
    </g>
    {license_badge}
  </g>
</svg>
"""


def update_profile_svg_cards(
    repositories,
    username,
    token,
    assets_dir,
    projects_json_path,
    write_fn,
):
    """Fetch GraphQL insights (when token is present) and refresh SVG cards."""
    if not token:
        return 0

    insights = fetch_github_insights(username, token)
    fallback_descriptions = load_project_descriptions(projects_json_path)
    repo_lookup = {repo["name"]: repo for repo in repositories}
    assets_path = Path(assets_dir)
    updated_count = 0

    stats_svg = render_stats_card(insights, len(repositories))
    if write_fn(assets_path / "github-stats.svg", stats_svg):
        updated_count += 1

    if insights["languages"]:
        langs_svg = render_top_languages_card(insights["languages"])
        if write_fn(assets_path / "top-langs.svg", langs_svg):
            updated_count += 1

    for repo_name, filename in PINNED_REPOSITORIES:
        detail = insights["repoDetails"].get(repo_name) or {}
        rest_repo = repo_lookup.get(repo_name) or {}
        description = (
            detail.get("description")
            or (
                ""
                if rest_repo.get("description") == "No repository description provided."
                else rest_repo.get("description", "")
            )
            or fallback_descriptions.get(repo_name)
            or "Cloud & software engineering project."
        )
        language = detail.get("language") or rest_repo.get("language") or "Python"
        color = detail.get("languageColor") or LANGUAGE_COLORS.get(language, "#8b949e")
        stars = detail.get("stars", rest_repo.get("stars", 0))
        forks = detail.get("forks", rest_repo.get("forks", 0))
        license_name = detail.get("license") or "MIT"
        pin_svg = render_pinned_repo_card(
            repo_name=repo_name,
            description=description,
            language=language,
            language_color=color,
            stars=stars,
            forks=forks,
            license_name=license_name,
        )
        if write_fn(assets_path / "pins" / filename, pin_svg):
            updated_count += 1

    if insights.get("calendarWeeks"):
        contrib_path = Path(assets_path).parent / "portfolio-website" / "frontend" / "public" / "contributions.json"
        contrib_payload = json.dumps(
            {
                "totalContributions": insights["contributionsLastYear"],
                "weeks": insights["calendarWeeks"],
            },
            indent=2,
        ) + "\n"
        if write_fn(contrib_path, contrib_payload):
            updated_count += 1

    return updated_count
