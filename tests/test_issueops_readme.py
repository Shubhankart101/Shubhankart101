import xml.etree.ElementTree as ET
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.issueops_readme import (
    GUESTBOOK_END,
    GUESTBOOK_START,
    POLL_END,
    POLL_START,
    README_PATH,
    ROOT,
    answer_concierge_issue,
    build_guestbook_row,
    parse_form_fields,
    parse_poll_choice,
    sanitize_cell,
    update_guestbook_markdown,
    update_poll_markdown,
)


class IssueOpsReadmeTests(unittest.TestCase):
    def test_sanitize_cell_neutralizes_injection_and_links(self):
        cleaned = sanitize_cell("Hi @all | `cmd` https://evil.test <script>alert(1)</script>\nnewline")
        self.assertNotIn("@", cleaned)
        self.assertNotIn("|", cleaned)
        self.assertNotIn("<script>", cleaned)
        self.assertNotIn("https://", cleaned)
        self.assertIn("(link)", cleaned)

    def test_parse_form_fields_reads_issue_form_markdown(self):
        body = (
            "### Role or Tag\n\nCloud Engineer\n\n"
            "### Favorite Project Here\n\nDevTrack\n\n"
            "### Message\n\nAwesome retro Mac OS desk!"
        )
        parsed = parse_form_fields(body)
        self.assertEqual(parsed["role or tag"], "Cloud Engineer")
        self.assertEqual(parsed["favorite project here"], "DevTrack")
        self.assertEqual(parsed["message"], "Awesome retro Mac OS desk!")

    def test_build_and_update_guestbook_markdown_rotates_latest_rows(self):
        row, reply = build_guestbook_row(
            author="priya-dev",
            body="### Role or Tag\nDevOps\n### Message\nClean Terraform setup!",
            created_date="2026-12-07",
        )
        self.assertIn("[@priya-dev](https://github.com/priya-dev)", row)
        self.assertIn("`DevOps`", row)
        self.assertIn("2026-12-07", row)
        self.assertIn("@priya-dev", reply)

        src = f"Top\n{GUESTBOOK_START}\n| Visitor | Tag | Message | Date |\n| :-- | :-- | :-- | :-- |\n| [@old](https://github.com/old) | `Old` | Old note | 2026-12-01 |\n{GUESTBOOK_END}\nBottom"
        updated = update_guestbook_markdown(src, row, max_rows=1)
        self.assertIn("priya-dev", updated)
        self.assertNotIn("Old note", updated)
        self.assertIn("Top", updated)
        self.assertIn("Bottom", updated)

    def test_answer_concierge_issue_matches_projects_and_topics(self):
        sample = [
            {
                "title": "production-rag-qa",
                "slug": "production-rag-qa",
                "category": "Agentic AI",
                "summary": "RAG evaluation platform with citation checks.",
                "stack": ["Python", "LangGraph", "RAG"],
                "repo_url": "https://github.com/Shubhankart101/production-rag-qa",
            }
        ]
        reply = answer_concierge_issue("Ask: RAG architecture?", "Tell me about LangGraph evals", projects=sample)
        self.assertIn("Agentic AI & RAG", reply)
        self.assertIn("production-rag-qa", reply)
        self.assertIn("gh repo clone Shubhankart101/production-rag-qa", reply)

    def test_readme_preserves_all_automation_markers_and_valid_svg_assets(self):
        readme = README_PATH.read_text(encoding="utf-8")
        for marker in (
            "<!-- GITHUB_REPO_STATS_START -->",
            "<!-- GITHUB_REPO_STATS_END -->",
            "<!-- SPOTIFY_CARD_START -->",
            "<!-- SPOTIFY_CARD_END -->",
            "<!-- FUN_CORNER_START -->",
            "<!-- FUN_CORNER_END -->",
            GUESTBOOK_START,
            GUESTBOOK_END,
            POLL_START,
            POLL_END,
        ):
            self.assertEqual(readme.count(marker), 1, f"Expected unique marker {marker}")

        row, _ = build_guestbook_row("smoke-tester", "### Role or Tag\nEngineer\n### Message\nInteractive README works!")
        updated = update_guestbook_markdown(readme, row)
        self.assertIn("@smoke-tester", updated)
        self.assertIn("<!-- FUN_CORNER_START -->", updated)

        choice = parse_poll_choice("Vote: Azure OpenAI + Terraform Kit", "")
        self.assertEqual(choice, "Azure OpenAI + Terraform Kit")
        updated_poll, poll_reply = update_poll_markdown(readme, choice)
        self.assertIn("Total community votes recorded: **5**", updated_poll)
        self.assertIn("Azure OpenAI + Terraform Kit", poll_reply)

        for svg_name in ("desk-map.svg", "desk-tour-preview.svg", "gh-readme-header.svg"):
            svg_text = (ROOT / "assets" / svg_name).read_text(encoding="utf-8")
            tree = ET.fromstring(svg_text)
            self.assertTrue(tree.tag.endswith("svg"))

        self.assertIn("Microsoft Certified Forward Deployed Engineer", readme)
        self.assertIn("GH-300", readme)
        resume_primary = ROOT / "RESUME.pdf"
        resume_public = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME.pdf"
        self.assertTrue(resume_primary.is_file() and resume_public.is_file())
        self.assertEqual(resume_primary.read_bytes(), resume_public.read_bytes())

        live_reply = answer_concierge_issue("Ask: Terraform and Azure?", "Which repos cover Terraform?")
        self.assertIn("Terraform & IaC", live_reply)


if __name__ == "__main__":
    unittest.main()
