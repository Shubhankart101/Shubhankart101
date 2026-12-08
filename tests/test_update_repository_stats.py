import io
import json
import sys
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.profile_cards import (
    fetch_github_insights,
    render_pinned_repo_card,
    render_stats_card,
    render_top_languages_card,
    update_profile_svg_cards,
)
from scripts.update_repository_stats import (
    END_MARKER,
    START_MARKER,
    build_profile_snapshot,
    fetch_repositories,
    normalize_repository,
    render_profile_metrics_strip,
    render_readme_section,
    render_recent_updates,
    replace_marked_section,
    summarize_repositories,
    sync_resume_markdown,
)


class RepositoryStatsTests(unittest.TestCase):
    def test_recent_updates_render_links_and_empty_state(self):
        block = render_recent_updates([("abc1234", "2026-12-08", "Add availability line")])
        self.assertIn("2026-12-08", block)
        self.assertIn("Add availability line", block)
        self.assertIn("/commit/abc1234", block)
        self.assertEqual(render_recent_updates([]), "_No recent updates yet._")
    def setUp(self):
        self.repositories = [
            {
                "name": "CloudKit",
                "url": "https://github.com/Shubhankart101/CloudKit",
                "description": "Cloud platform tooling",
                "language": "Python",
                "stars": 5,
                "forks": 2,
                "watchers": 7,
                "openIssues": 1,
                "updatedAt": "2026-10-10T12:00:00Z",
                "isFork": False,
                "isArchived": False,
            },
            {
                "name": "PipelineLab",
                "url": "https://github.com/Shubhankart101/PipelineLab",
                "description": "Build pipeline examples",
                "language": "Python",
                "stars": 3,
                "forks": 1,
                "watchers": 4,
                "openIssues": 2,
                "updatedAt": "2026-10-12T12:00:00Z",
                "isFork": True,
                "isArchived": False,
            },
            {
                "name": "SiteNotes",
                "url": "https://github.com/Shubhankart101/SiteNotes",
                "description": "Static documentation",
                "language": "Other",
                "stars": 2,
                "forks": 0,
                "watchers": 2,
                "openIssues": 0,
                "updatedAt": "invalid-date",
                "isFork": False,
                "isArchived": True,
            },
        ]

    def test_normalize_repository_handles_missing_stats_and_language(self):
        normalized = normalize_repository({
            "name": "NoLanguage",
            "html_url": "https://github.com/Shubhankart101/NoLanguage",
        })

        self.assertEqual(normalized["language"], "Other")
        self.assertEqual(normalized["description"], "No repository description provided.")
        self.assertEqual(normalized["stars"], 0)
        self.assertFalse(normalized["isFork"])

    def test_summary_adds_total_metrics_and_language_groups(self):
        summary = summarize_repositories(self.repositories)

        self.assertEqual(summary["repositories"], 3)
        self.assertEqual(summary["stars"], 10)
        self.assertEqual(summary["forks"], 3)
        self.assertEqual(summary["watchers"], 13)
        self.assertEqual(summary["openIssues"], 3)
        self.assertEqual(summary["sourceRepositories"], 2)
        self.assertEqual(summary["forkRepositories"], 1)
        self.assertEqual(summary["archivedRepositories"], 1)
        self.assertEqual(summary["languages"]["Python"]["repositories"], 2)
        self.assertEqual(summary["languages"]["Other"]["stars"], 2)

    def test_readme_renderer_includes_grouped_and_per_repository_stats(self):
        rendered = render_readme_section(self.repositories)

        self.assertTrue(rendered.startswith("<details>"))
        self.assertTrue(rendered.endswith("</details>"))
        self.assertIn("[ OK ] 3 public repositories", rendered)
        self.assertIn("### Grouped by primary language", rendered)
        self.assertIn("### Every public repository", rendered)
        self.assertIn("[CloudKit](https://github.com/Shubhankart101/CloudKit)", rendered)
        self.assertIn("| Other | 1 | 2 | 0 | 2 |", rendered)
        self.assertIn("| [SiteNotes](https://github.com/Shubhankart101/SiteNotes) | Other | 2 | 0 | 2 | 0 | Unknown | Archived |", rendered)

    def test_replace_marked_section_preserves_surrounding_readme(self):
        source = f"Before\n{START_MARKER}\nold\n{END_MARKER}\nAfter"

        updated = replace_marked_section(source, "generated")

        self.assertIn("Before", updated)
        self.assertIn("generated", updated)
        self.assertIn("After", updated)
        self.assertNotIn("old", updated)

    def test_replace_marked_section_rejects_missing_or_duplicate_markers(self):
        with self.assertRaises(ValueError):
            replace_marked_section("no markers", "generated")
        with self.assertRaises(ValueError):
            replace_marked_section(f"{START_MARKER}{END_MARKER}{START_MARKER}{END_MARKER}", "generated")

    def test_fetch_repositories_follows_all_api_pages(self):
        first_page = [
            {
                "name": f"Repo{number:03}",
                "html_url": f"https://github.com/Shubhankart101/Repo{number:03}",
                "language": "Python",
                "stargazers_count": 1,
            }
            for number in range(100)
        ]
        second_page = [{
            "name": "LastRepo",
            "html_url": "https://github.com/Shubhankart101/LastRepo",
            "language": None,
        }]
        response_pages = [
            io.BytesIO(json.dumps(first_page).encode("utf-8")),
            io.BytesIO(json.dumps(second_page).encode("utf-8")),
        ]
        with patch("urllib.request.urlopen", side_effect=response_pages) as open_url:
            repositories = fetch_repositories("test-token")

        self.assertEqual(len(repositories), 101)
        self.assertEqual(repositories[-1]["name"], "Repo099")
        self.assertEqual(repositories[0]["language"], "Other")
        self.assertEqual(open_url.call_count, 2)
        self.assertIn("page=2", open_url.call_args_list[1].args[0].full_url)
        self.assertEqual(open_url.call_args_list[0].args[0].get_header("Authorization"), "Bearer test-token")

    def test_build_profile_snapshot_and_sync_resume_markdown(self):
        snapshot = build_profile_snapshot(
            self.repositories,
            featured_count=39,
            contributions_last_year=512,
            now=datetime(2027, 1, 15, 10, 0, tzinfo=timezone.utc),
        )
        self.assertEqual(snapshot["years_experience"], 9)
        self.assertEqual(snapshot["public_repositories"], 3)
        self.assertEqual(snapshot["source_repositories"], 2)
        self.assertEqual(snapshot["stars"], 10)
        self.assertEqual(snapshot["contributions_last_year"], 512)

        strip = render_profile_metrics_strip(snapshot)
        self.assertIn("REPOS-3%20(2%20orig)", strip)
        self.assertIn("CONTRIBS-512%2B%20yr", strip)
        self.assertIn("UPTIME-9%2B%20yrs", strip)
        self.assertIn("L3%20MTTR-25%25%20faster", strip)
        self.assertIn("Synced-2027--01--15-30363D", strip)
        self.assertIn('alt="Synced: 2027-01-15"', strip)
        self.assertIn("[ OK ] 3 public repos (2 original)", strip)
        self.assertIn("labelColor=0a0c08", strip)

        sample_md = (
            "8+ Years Experience\n"
            "with **8+ years of experience**\n"
            "### Selected Open-Source & Forward Deployed Blueprints (old)\n"
            "## CERTIFICATIONS & CREDENTIALS (16 VERIFIED)\n"
        )
        synced = sync_resume_markdown(sample_md, snapshot)
        self.assertIn("9+ Years Experience", synced)
        self.assertIn("**9+ years of experience**", synced)
        self.assertIn("(3 public repos · 2 original · [github.com/Shubhankart101]", synced)
        self.assertIn("## CERTIFICATIONS & CREDENTIALS (17 VERIFIED)", synced)


class ProfileCardsTests(unittest.TestCase):
    def test_render_stats_card_includes_metrics_and_valid_svg(self):
        svg = render_stats_card(
            {
                "sourceRepos": 42,
                "stars": 12,
                "commitsThisYear": 417,
                "contributionsLastYear": 460,
                "pullRequests": 5,
            },
            public_repos_count=54,
            year=2026,
        )

        self.assertTrue(svg.startswith("<svg "))
        self.assertIn("54 (42 original)", svg)
        self.assertIn("Total Commits (2026):", svg)
        self.assertIn("417", svg)
        self.assertIn("460", svg)
        self.assertIn("12", svg)

    def test_render_top_languages_card_calculates_percentages(self):
        svg = render_top_languages_card(
            [
                {"name": "Python", "bytes": 750, "color": "#3572A5"},
                {"name": "C#", "bytes": 250, "color": "#7355dd"},
            ]
        )

        self.assertIn("Most Used Languages", svg)
        self.assertIn("Python 75.00%", svg)
        self.assertIn("C# 25.00%", svg)

    def test_render_pinned_repo_card_wraps_and_truncates_long_description(self):
        long_desc = " ".join(["word"] * 40)
        svg = render_pinned_repo_card(
            repo_name="DemoRepo",
            description=long_desc,
            language="Python",
            language_color="#3572A5",
            stars=3,
            forks=1,
            license_name="MIT",
        )

        self.assertIn("DemoRepo", svg)
        self.assertIn("...", svg)
        self.assertIn("MIT", svg)
        self.assertIn("Python", svg)

    def test_fetch_github_insights_excludes_noisy_repos_and_aggregates_languages(self):
        graphql_response = {
            "data": {
                "user": {
                    "repositories": {
                        "totalCount": 2,
                        "pageInfo": {"hasNextPage": False, "endCursor": None},
                        "nodes": [
                            {
                                "name": "Python_DSA",
                                "description": None,
                                "stargazerCount": 0,
                                "forkCount": 0,
                                "licenseInfo": None,
                                "primaryLanguage": {"name": "Python", "color": "#3572A5"},
                                "languages": {
                                    "edges": [
                                        {"size": 999999, "node": {"name": "C", "color": "#555555"}}
                                    ]
                                },
                            },
                            {
                                "name": "DevTrack",
                                "description": "Issue tracker",
                                "stargazerCount": 4,
                                "forkCount": 1,
                                "licenseInfo": {"spdxId": "MIT"},
                                "primaryLanguage": {"name": "Python", "color": "#3572A5"},
                                "languages": {
                                    "edges": [
                                        {"size": 800, "node": {"name": "Python", "color": "#3572A5"}},
                                        {"size": 200, "node": {"name": "HCL", "color": "#844FBA"}},
                                    ]
                                },
                            },
                        ],
                    },
                    "pullRequests": {"totalCount": 2},
                    "issues": {"totalCount": 1},
                    "contributionsCollection": {
                        "totalCommitContributions": 150,
                        "restrictedContributionsCount": 10,
                        "contributionCalendar": {"totalContributions": 180},
                    },
                }
            }
        }
        payload = io.BytesIO(json.dumps(graphql_response).encode("utf-8"))
        with patch("urllib.request.urlopen", return_value=payload):
            insights = fetch_github_insights("Shubhankart101", "test-token")

        self.assertEqual(insights["commitsThisYear"], 160)
        self.assertEqual(insights["contributionsLastYear"], 180)
        self.assertEqual(insights["stars"], 4)
        self.assertEqual([lang["name"] for lang in insights["languages"]], ["Python", "HCL"])

    def test_update_profile_svg_cards_skips_when_token_is_missing(self):
        written = {}

        def fake_write(path, content):
            written[path] = content
            return True

        count = update_profile_svg_cards([], "Shubhankart101", None, "assets", "projects.json", fake_write)
        self.assertEqual(count, 0)
        self.assertEqual(written, {})


if __name__ == "__main__":
    unittest.main()
