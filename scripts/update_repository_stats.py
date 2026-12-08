"""Refresh GitHub repository statistics in the profile README and static backup."""

import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
README_PATH = ROOT / "README.md"
RESUME_MD_PATH = ROOT / "RESUME.md"
PUBLIC_DIR = ROOT / "portfolio-website" / "frontend" / "public"
STATIC_JSON_PATH = PUBLIC_DIR / "repos.json"
PROFILE_JSON_PATH = PUBLIC_DIR / "profile.json"
CONTRIBUTIONS_JSON_PATH = PUBLIC_DIR / "contributions.json"
ASSETS_DIR = ROOT / "assets"
PROJECTS_JSON_PATH = PUBLIC_DIR / "projects.json"
USERNAME = "Shubhankart101"
START_MARKER = "<!-- GITHUB_REPO_STATS_START -->"
END_MARKER = "<!-- GITHUB_REPO_STATS_END -->"
PROFILE_METRICS_START = "<!-- PROFILE_METRICS_START -->"
PROFILE_METRICS_END = "<!-- PROFILE_METRICS_END -->"
RECENT_UPDATES_START = "<!-- RECENT_UPDATES_START -->"
RECENT_UPDATES_END = "<!-- RECENT_UPDATES_END -->"
BOT_AUTHORS = ("github-actions", "dependabot")
IST_TZ = timezone(timedelta(hours=5, minutes=30))
CAREER_START_YEAR = 2018
API_URL = f"https://api.github.com/users/{USERNAME}/repos"
PER_PAGE = 100

try:
    from scripts.profile_cards import update_profile_svg_cards
except ImportError:
    from profile_cards import update_profile_svg_cards


def normalize_repository(repository):
    return {
        "name": repository["name"],
        "url": repository["html_url"],
        "description": repository.get("description") or "No repository description provided.",
        "language": repository.get("language") or "Other",
        "stars": int(repository.get("stargazers_count") or 0),
        "forks": int(repository.get("forks_count") or 0),
        "watchers": int(repository.get("watchers_count") or 0),
        "openIssues": int(repository.get("open_issues_count") or 0),
        "updatedAt": repository.get("updated_at") or "",
        "isFork": bool(repository.get("fork")),
        "isArchived": bool(repository.get("archived")),
    }


def fetch_repositories(token=None):
    repositories = []
    page = 1
    while True:
        query = urllib.parse.urlencode({"per_page": PER_PAGE, "page": page, "sort": "full_name"})
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "Shubhankart101-portfolio-stats",
            "X-GitHub-Api-Version": "2022-11-28",
        }
        if token:
            headers["Authorization"] = f"Bearer {token}"
        request = urllib.request.Request(f"{API_URL}?{query}", headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                payload = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as error:
            body = error.read().decode("utf-8", errors="replace")
            try:
                detail = json.loads(body).get("message", body)
            except json.JSONDecodeError:
                detail = body
            raise RuntimeError(f"GitHub API request failed ({error.code}): {detail}") from error
        except urllib.error.URLError as error:
            raise RuntimeError(f"Could not reach the GitHub API: {error.reason}") from error

        if not isinstance(payload, list):
            raise RuntimeError("GitHub API returned an unexpected repository payload.")
        repositories.extend(normalize_repository(repository) for repository in payload)
        if len(payload) < PER_PAGE:
            return sorted(repositories, key=lambda repository: repository["name"].casefold())
        page += 1


def summarize_repositories(repositories):
    groups = defaultdict(lambda: {"repositories": 0, "stars": 0, "forks": 0, "watchers": 0})
    for repository in repositories:
        language = repository.get("language") or "Other"
        group = groups[language]
        group["repositories"] += 1
        group["stars"] += repository["stars"]
        group["forks"] += repository["forks"]
        group["watchers"] += repository["watchers"]

    return {
        "repositories": len(repositories),
        "stars": sum(repository["stars"] for repository in repositories),
        "forks": sum(repository["forks"] for repository in repositories),
        "watchers": sum(repository["watchers"] for repository in repositories),
        "openIssues": sum(repository["openIssues"] for repository in repositories),
        "sourceRepositories": sum(not repository["isFork"] for repository in repositories),
        "forkRepositories": sum(repository["isFork"] for repository in repositories),
        "archivedRepositories": sum(repository["isArchived"] for repository in repositories),
        "languages": groups,
    }


def markdown_cell(value):
    return str(value).replace("|", "\\|").replace("\r", " ").replace("\n", " ")


def display_date(value):
    if not value:
        return "Unknown"
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).date().isoformat()
    except ValueError:
        return "Unknown"


def render_readme_section(repositories):
    summary = summarize_repositories(repositories)
    lines = [
        "<details>",
        f"<summary><strong>[ OK ] {summary['repositories']} public repositories · {summary['stars']} stars · {summary['forks']} forks</strong></summary>",
        "",
        f"**{summary['sourceRepositories']} original · {summary['forkRepositories']} forks · {summary['watchers']} watchers · {summary['openIssues']} open issues**",
        "",
        "### Grouped by primary language",
        "",
        "| Language | Repositories | Stars | Forks | Watchers |",
        "|:--|--:|--:|--:|--:|",
    ]
    language_rows = sorted(summary["languages"].items(), key=lambda item: (-item[1]["repositories"], item[0].casefold()))
    for language, metrics in language_rows:
        lines.append(
            f"| {markdown_cell(language)} | {metrics['repositories']} | {metrics['stars']} | {metrics['forks']} | {metrics['watchers']} |"
        )

    lines.extend([
        "",
        "### Every public repository",
        "",
        "| Repository | Primary language | Stars | Forks | Watchers | Open issues | Updated | Type |",
        "|:--|:--|--:|--:|--:|--:|:--|:--|",
    ])
    for repository in sorted(repositories, key=lambda item: item["name"].casefold()):
        repo_name = markdown_cell(repository["name"])
        repo_url = repository["url"]
        repo_type = "Fork" if repository["isFork"] else "Archived" if repository["isArchived"] else "Source"
        lines.append(
            f"| [{repo_name}]({repo_url}) | {markdown_cell(repository['language'])} | {repository['stars']} | {repository['forks']} | {repository['watchers']} | {repository['openIssues']} | {display_date(repository['updatedAt'])} | {repo_type} |"
        )
    lines.extend([
        "",
        "<sub>Generated from GitHub's public API, grouped by each repository's primary language.</sub>",
        "",
        "</details>",
    ])
    return "\n".join(lines)


def replace_marked_section(readme, generated_section, start_marker=START_MARKER, end_marker=END_MARKER):
    if readme.count(start_marker) != 1 or readme.count(end_marker) != 1:
        raise ValueError("README must contain exactly one repository stats marker pair.")
    start = readme.index(start_marker) + len(start_marker)
    end = readme.index(end_marker)
    if start >= end:
        raise ValueError("Repository stats markers are in the wrong order.")
    return readme[:start] + "\n" + generated_section + "\n" + readme[end:]


def compute_years_experience(now=None):
    ref = now or datetime.now(IST_TZ)
    return max(8, ref.year - CAREER_START_YEAR)


def load_json_if_exists(path, default):
    if not path.is_file():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return default


def build_profile_snapshot(
    repositories,
    featured_count=29,
    contributions_last_year=460,
    now=None,
):
    summary = summarize_repositories(repositories)
    current_ist = (now or datetime.now(timezone.utc)).astimezone(IST_TZ)
    top_langs = sorted(
        summary["languages"].items(),
        key=lambda item: (-item[1]["repositories"], item[0].casefold()),
    )[:6]
    return {
        "name": "Shubhankar Thapliyal",
        "role": "Technical Lead · Microsoft Certified Forward Deployed Engineer",
        "location": "New Delhi, India",
        "email": "shubhankar.thapliyal@gmail.com",
        "linkedin": "https://www.linkedin.com/in/shubhankarthapliyal",
        "github": f"https://github.com/{USERNAME}",
        "years_experience": compute_years_experience(current_ist),
        "deployment_improvement": 35,
        "incident_resolution_improvement": 25,
        "genai_scripting_reduction": 60,
        "credentials_count": 17,
        "public_repositories": summary["repositories"],
        "source_repositories": summary["sourceRepositories"],
        "fork_repositories": summary["forkRepositories"],
        "stars": summary["stars"],
        "forks": summary["forks"],
        "watchers": summary["watchers"],
        "open_issues": summary["openIssues"],
        "featured_projects": int(featured_count),
        "contributions_last_year": int(contributions_last_year),
        "top_languages": [
            {
                "name": name,
                "repositories": metrics["repositories"],
                "stars": metrics["stars"],
            }
            for name, metrics in top_langs
        ],
        "updated_at": current_ist.date().isoformat(),
        "updated_ist": current_ist.strftime("%Y-%m-%d %H:%M IST"),
    }


def render_profile_metrics_strip(profile):
    """Render live Shields summary badges synced across README, resumes, and UI views."""
    repos = int(profile.get("public_repositories") or 0)
    orig = int(profile.get("source_repositories") or 0)
    contribs = int(profile.get("contributions_last_year") or 0)
    years = int(profile.get("years_experience") or 8)
    certs = int(profile.get("credentials_count") or 17)
    synced = urllib.parse.quote(str(profile.get("updated_at") or "Live")).replace("-", "--")
    badges = [
        ("REPOS", f"{repos}%20({orig}%20orig)", "1f9c41"),
        ("CONTRIBS", f"{contribs}%2B%20yr", "1f9c41"),
        ("UPTIME", f"{years}%2B%20yrs", "c77700"),
        ("CERTS", f"{certs}%20verified", "d4a017"),
        ("IaC%20Speed", "35%25%20faster", "b3201b"),
        ("L3%20MTTR", "25%25%20faster", "b3201b"),
        ("Synced", synced, "30363D"),
    ]
    imgs = "\n".join(
        f'  <img src="https://img.shields.io/badge/{lbl}-{val}-{col}?style=flat-square&labelColor=0a0c08" alt="{lbl.replace("%20", " ")}: {val.replace("--", "-").replace("%20", " ").replace("%2B", "+").replace("%25", "%")}" />'
        for lbl, val, col in badges
    )
    status = (
        "```text\n"
        f"C:\\> STATUS /LIVE\n"
        f"[ OK ] {repos} public repos ({orig} original)\n"
        f"[ OK ] {contribs}+ contributions, last year\n"
        f"[ OK ] synced {profile.get('updated_at') or 'live'}\n"
        "```\n\n"
    )
    return f'{status}<p align="center">\n{imgs}\n</p>'


def sync_resume_markdown(resume_text, profile):
    """Keep years of experience, public repo total, and credential count fresh in pure ATS Markdown."""
    years = int(profile.get("years_experience") or 8)
    repos = int(profile.get("public_repositories") or 55)
    orig = int(profile.get("source_repositories") or 42)
    certs = int(profile.get("credentials_count") or 17)
    updated = re.sub(r"\b\d+\+\s+Years Experience\b", f"{years}+ Years Experience", resume_text)
    updated = re.sub(r"\*\*\d+\+\s+years of experience\*\*", f"**{years}+ years of experience**", updated)
    updated = re.sub(
        r"## CERTIFICATIONS & CREDENTIALS \(\d+ VERIFIED\)",
        f"## CERTIFICATIONS & CREDENTIALS ({certs} VERIFIED)",
        updated,
    )
    updated = re.sub(
        r"### Selected Open-Source & Forward Deployed Blueprints\b.*",
        f"### Selected Open-Source & Forward Deployed Blueprints ({repos} public repos · {orig} original · [github.com/Shubhankart101](https://github.com/Shubhankart101))",
        updated,
    )
    return updated


def write_if_changed(path, content):
    previous = path.read_text(encoding="utf-8") if path.exists() else None
    if previous != content:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8", newline="\n")
        return True
    return False


def get_recent_commits(limit=5, repo_root=None):
    """Return the latest human commits as (sha, date, subject), skipping bots and merges."""
    try:
        output = subprocess.run(
            ["git", "log", "--no-merges", "-n", "60", "--format=%h%x1f%as%x1f%an%x1f%s"],
            cwd=repo_root or Path(__file__).resolve().parent.parent,
            capture_output=True,
            text=True,
            check=True,
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        return []
    commits = []
    for line in output.splitlines():
        parts = line.split("\x1f")
        if len(parts) != 4:
            continue
        sha, date, author, subject = parts
        if any(bot in author.lower() for bot in BOT_AUTHORS) or subject.startswith("Merge "):
            continue
        commits.append((sha, date, subject))
        if len(commits) == limit:
            break
    return commits


def render_recent_updates(commits):
    if not commits:
        return "_No recent updates yet._"
    lines = ["**Recent updates**", ""]
    for sha, date, subject in commits:
        lines.append(f"- `{date}` {markdown_cell(subject)} ([`{sha}`](https://github.com/{USERNAME}/{USERNAME}/commit/{sha}))")
    return "\n".join(lines)


def refresh_readme_text(readme, repositories, profile_snapshot, recent_commits=None):
    updated = replace_marked_section(readme, render_readme_section(repositories))
    if recent_commits is not None and RECENT_UPDATES_START in updated and RECENT_UPDATES_END in updated:
        updated = replace_marked_section(
            updated,
            render_recent_updates(recent_commits),
            start_marker=RECENT_UPDATES_START,
            end_marker=RECENT_UPDATES_END,
        )
    if PROFILE_METRICS_START in updated and PROFILE_METRICS_END in updated:
        updated = replace_marked_section(
            updated,
            render_profile_metrics_strip(profile_snapshot),
            start_marker=PROFILE_METRICS_START,
            end_marker=PROFILE_METRICS_END,
        )
    return updated


def refresh_readme_only(token=None):
    """Regenerate only README.md; leave RESUME files and portfolio-website data untouched."""
    try:
        repositories = fetch_repositories(token)
    except RuntimeError as error:
        print(f"Warning: using committed repos.json snapshot: {error}", file=sys.stderr)
        repositories = load_json_if_exists(STATIC_JSON_PATH, [])
    projects = load_json_if_exists(PROJECTS_JSON_PATH, [])
    contributions = load_json_if_exists(CONTRIBUTIONS_JSON_PATH, {})
    featured_count = len(projects) if isinstance(projects, list) and projects else 29
    contribs_last_year = int(contributions.get("totalContributions") or 460) if isinstance(contributions, dict) else 460
    profile_snapshot = build_profile_snapshot(
        repositories,
        featured_count=featured_count,
        contributions_last_year=contribs_last_year,
    )
    readme = README_PATH.read_text(encoding="utf-8")
    changed = write_if_changed(README_PATH, refresh_readme_text(readme, repositories, profile_snapshot, get_recent_commits()))
    print(f"Fetched {len(repositories)} public repositories. README updated: {changed}.")


def main():
    token = os.getenv("GITHUB_TOKEN")
    if "--readme-only" in sys.argv[1:]:
        refresh_readme_only(token)
        return
    repositories = fetch_repositories(token)
    json_snapshot = json.dumps(repositories, indent=2, ensure_ascii=False) + "\n"
    snapshot_changed = write_if_changed(STATIC_JSON_PATH, json_snapshot)

    cards_updated = 0
    if token:
        try:
            cards_updated = update_profile_svg_cards(
                repositories=repositories,
                username=USERNAME,
                token=token,
                assets_dir=ASSETS_DIR,
                projects_json_path=PROJECTS_JSON_PATH,
                write_fn=write_if_changed,
            )
        except (OSError, RuntimeError, ValueError) as error:
            print(f"Warning: skipped SVG profile card refresh: {error}", file=sys.stderr)

    projects = load_json_if_exists(PROJECTS_JSON_PATH, [])
    contributions = load_json_if_exists(CONTRIBUTIONS_JSON_PATH, {})
    featured_count = len(projects) if isinstance(projects, list) and projects else 29
    contribs_last_year = int(contributions.get("totalContributions") or 460) if isinstance(contributions, dict) else 460
    profile_snapshot = build_profile_snapshot(
        repositories,
        featured_count=featured_count,
        contributions_last_year=contribs_last_year,
    )
    profile_json = json.dumps(profile_snapshot, indent=2, ensure_ascii=False) + "\n"
    profile_changed = write_if_changed(PROFILE_JSON_PATH, profile_json)

    readme = README_PATH.read_text(encoding="utf-8")
    updated_readme = refresh_readme_text(readme, repositories, profile_snapshot, get_recent_commits())
    readme_changed = write_if_changed(README_PATH, updated_readme)

    resume_changed = False
    if RESUME_MD_PATH.is_file():
        resume_md = RESUME_MD_PATH.read_text(encoding="utf-8")
        synced_md = sync_resume_markdown(resume_md, profile_snapshot)
        resume_changed = write_if_changed(RESUME_MD_PATH, synced_md)

    pdf_updated = False
    try:
        try:
            from scripts.generate_resume import main as generate_resume_main
        except ImportError:
            from generate_resume import main as generate_resume_main
        generate_resume_main()
        pdf_updated = True
    except ImportError:
        pass
    except (OSError, RuntimeError, ValueError) as error:
        print(f"Warning: skipped PDF resume regeneration: {error}", file=sys.stderr)

    print(f"Fetched {len(repositories)} public repositories.")
    print(
        f"README updated: {readme_changed}; repos.json updated: {snapshot_changed}; "
        f"profile.json updated: {profile_changed}; RESUME.md updated: {resume_changed}; "
        f"PDF regenerated: {pdf_updated}; SVG cards updated: {cards_updated}."
    )


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, ValueError) as error:
        print(f"Repository stats update failed: {error}", file=sys.stderr)
        raise SystemExit(1) from error
