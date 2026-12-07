import importlib.util
import re
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

HAS_PYPDF = importlib.util.find_spec("pypdf") is not None
HAS_REPORTLAB = importlib.util.find_spec("reportlab") is not None
HAS_PDF_DEPS = HAS_PYPDF and HAS_REPORTLAB
PRIMARY_PDF = ROOT / "RESUME.pdf"
FRONTEND_PUBLIC_PDF = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME.pdf"
ONE_PAGE_PDF = ROOT / "RESUME-1PAGE.pdf"
FRONTEND_PUBLIC_ONE_PAGE_PDF = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME-1PAGE.pdf"

if HAS_PYPDF:
    from pypdf import PdfReader
else:
    PdfReader = None

if HAS_REPORTLAB:
    import scripts.generate_resume as gr
else:
    gr = None

REQUIRED_ATS_TOKENS = (
    "Shubhankar Thapliyal",
    "Microsoft Certified Forward Deployed Engineer",
    "GH-300",
    "Terraform",
    "Ansible",
    "Kubernetes",
    "LangGraph",
    "MCP",
    "Wipro",
    "AAPC",
    "Mindtree",
    "US Bank",
    "Aberdeen Standard Investments",
    "Terraform Associate (003)",
    "Reading Technical Books",
    "Horology",
    "Motorcycle Restoration",
    "Cobertura",
    "IGNOU",
    "UPES",
    "Airtel",
    "msfde-uc004-healthcare-lab",
    "msfde-uc007-fs-lab",
    "production-rag-qa",
    "DiscoverAndUseLocalMCP",
    "DevTrack",
    "SubLedger",
    "WEB_API_L1",
)

EXPECTED_MD_HEADINGS = (
    "# SHUBHANKAR THAPLIYAL",
    "## PROFESSIONAL SUMMARY",
    "## CORE TECHNICAL COMPETENCIES",
    "## PROFESSIONAL EXPERIENCE",
    "## KEY ENTERPRISE & FORWARD DEPLOYED PROJECTS",
    "## CERTIFICATIONS & CREDENTIALS (17 VERIFIED)",
    "## INTERNSHIPS",
    "## EDUCATION",
    "## ADDITIONAL INFORMATION",
)


class GenerateResumeTests(unittest.TestCase):
    def test_resume_markdown_is_pure_ats_clean_without_html_or_badges(self):
        md_path = ROOT / "RESUME.md"
        self.assertTrue(md_path.is_file(), "RESUME.md must exist")
        content = md_path.read_text(encoding="utf-8")

        html_tag_matches = re.findall(r"</?[a-zA-Z][^>]*>", content)
        self.assertEqual(
            html_tag_matches,
            [],
            f"RESUME.md must not contain HTML tags, found: {html_tag_matches}",
        )
        self.assertNotIn("img.shields.io", content, "RESUME.md must not embed badge images")
        self.assertNotIn("&amp;", content, "RESUME.md must use plain Markdown '&' instead of HTML entities")

        for heading in EXPECTED_MD_HEADINGS:
            self.assertIn(heading, content, f"Missing expected ATS heading: {heading}")

        for token in REQUIRED_ATS_TOKENS:
            self.assertIn(token, content, f"RESUME.md missing required ATS token: {token}")

    def test_synced_pdfs_exist_and_have_exact_byte_parity(self):
        self.assertTrue(PRIMARY_PDF.is_file(), "Root RESUME.pdf must exist")
        self.assertTrue(FRONTEND_PUBLIC_PDF.is_file(), "Frontend public RESUME.pdf must exist")
        primary_bytes = PRIMARY_PDF.read_bytes()
        public_bytes = FRONTEND_PUBLIC_PDF.read_bytes()
        self.assertTrue(primary_bytes.startswith(b"%PDF-"))
        self.assertEqual(
            primary_bytes,
            public_bytes,
            "RESUME.pdf and portfolio-website/frontend/public/RESUME.pdf must be byte-identical",
        )
        self.assertEqual(ONE_PAGE_PDF.read_bytes(), FRONTEND_PUBLIC_ONE_PAGE_PDF.read_bytes())

    def test_plain_text_resume_copy_matches_markdown(self):
        public_text = ROOT / "portfolio-website" / "frontend" / "public" / "RESUME.txt"
        self.assertTrue(public_text.is_file(), "Run scripts/generate_resume.py to create RESUME.txt")
        self.assertEqual(public_text.read_text(encoding="utf-8"), (ROOT / "RESUME.md").read_text(encoding="utf-8"))

    @unittest.skipUnless(HAS_PDF_DEPS, "Requires reportlab and pypdf")
    def test_one_page_resume_is_readable_ats_ordered_and_keeps_company_projects_unlinked(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            temp_pdf = Path(tmp_dir) / "RESUME-1PAGE.pdf"
            metrics = gr.generate_pdf(temp_pdf, compact=True, total_pages=1)
            self.assertEqual(metrics["pages"], 1)
            self.assertGreaterEqual(metrics["fill_ratios"][0], 0.80)
            self.assertLessEqual(metrics["fill_ratios"][0], 0.98)

            reader = PdfReader(str(temp_pdf))
            page = reader.pages[0]
            text = page.extract_text()
            first_line = next(line.strip() for line in text.splitlines() if line.strip())
            self.assertEqual(first_line, "Shubhankar Thapliyal")
            self.assertIn("SELECTED ENTERPRISE PROJECTS", text)
            self.assertIn("US Bank", text)
            self.assertTrue(text.strip().endswith("Page 1 of 1"))
            self.assertEqual(len(page.images), 0)
            links = [
                annotation.get_object().get("/A", {}).get("/URI", "")
                for annotation in page.get("/Annots", [])
            ]
            self.assertFalse(
                any("usbank" in link.lower() or "wipro" in link.lower() for link in links),
                f"Private company projects must not be assigned guessed URLs: {links}",
            )

    @unittest.skipUnless(HAS_PDF_DEPS, "Requires reportlab and pypdf")
    def test_generate_pdf_produces_two_ats_ordered_image_free_pages(self):
        with tempfile.TemporaryDirectory() as tmp_dir:
            temp_pdf = Path(tmp_dir) / "RESUME.pdf"
            metrics = gr.generate_pdf(temp_pdf)

            self.assertEqual(metrics["pages"], 2, "Generated PDF must be strictly 2 pages")
            for idx, ratio in enumerate(metrics["fill_ratios"], start=1):
                self.assertGreaterEqual(ratio, 0.85, f"Page {idx} fill ratio too sparse: {ratio}")
                self.assertLessEqual(ratio, 0.97, f"Page {idx} fill ratio too crowded: {ratio}")

            reader = PdfReader(str(temp_pdf))
            self.assertEqual(len(reader.pages), 2)

            for page_idx, page in enumerate(reader.pages, start=1):
                self.assertEqual(
                    len(page.images),
                    0,
                    f"ATS PDF page {page_idx} must not embed profile photos or raster images",
                )

            page1_text = reader.pages[0].extract_text()
            page2_text = reader.pages[1].extract_text()
            normalized_full_text = re.sub(r"\s+", " ", f"{page1_text}\n{page2_text}")

            first_line = next(line.strip() for line in page1_text.splitlines() if line.strip())
            self.assertEqual(
                first_line,
                "Shubhankar Thapliyal",
                f"Page 1 extracted stream must begin with candidate name, got: {first_line!r}",
            )
            self.assertTrue(
                page1_text.strip().endswith("Page 1 of 2"),
                "Page 1 footer must appear at the end of stream extraction",
            )
            self.assertTrue(
                page2_text.strip().endswith("Page 2 of 2"),
                "Page 2 footer must appear at the end of stream extraction",
            )

            # Verify logical top-to-bottom section sequence
            p1_positions = [
                page1_text.index("PROFESSIONAL SUMMARY"),
                page1_text.index("KEY ACHIEVEMENTS"),
                page1_text.index("TECHNICAL SKILLS"),
                page1_text.index("PROFESSIONAL EXPERIENCE"),
                page1_text.index("Technical Lead · Microsoft Certified Forward Deployed Engineer — Wipro"),
                page1_text.index("DevOps Engineer — AAPC"),
                page1_text.index("Engineer — Mindtree Limited"),
            ]
            self.assertEqual(p1_positions, sorted(p1_positions), "Page 1 sections must appear in logical order")

            p2_positions = [
                page2_text.index("PROJECTS"),
                page2_text.index("CERTIFICATIONS (17 VERIFIED)"),
                page2_text.index("EDUCATION & INTERNSHIP"),
                page2_text.index("ADDITIONAL INFORMATION"),
            ]
            self.assertEqual(p2_positions, sorted(p2_positions), "Page 2 sections must appear in logical order")

            for token in REQUIRED_ATS_TOKENS:
                self.assertIn(token, normalized_full_text, f"RESUME.pdf missing required ATS token: {token}")

            # ATS rules: dates share the role line, skills use "Category: values", metadata carries keywords
            self.assertRegex(page1_text, r"Engineer — Mindtree Limited \| Apr 2018 – May 2021")
            self.assertRegex(page1_text, r"DevOps Engineer — AAPC \| May 2021 – Aug 2025")
            self.assertIn("Infrastructure as Code:", page1_text)
            self.assertIn("shubhankar.thapliyal@gmail.com", page1_text)
            self.assertIn("Terraform", reader.metadata.get("/Keywords", ""))
            self.assertIn("Azure", reader.metadata.get("/Subject", ""))

    @unittest.skipUnless(HAS_PYPDF, "Requires pypdf")
    def test_committed_pdf_matches_expected_two_page_ats_content(self):
        reader = PdfReader(str(PRIMARY_PDF))
        self.assertEqual(len(reader.pages), 2)
        raw_combined = "\n".join(page.extract_text() for page in reader.pages)
        normalized_combined = re.sub(r"\s+", " ", raw_combined)
        for token in REQUIRED_ATS_TOKENS:
            self.assertIn(token, normalized_combined, f"Committed RESUME.pdf missing ATS token: {token}")

    @unittest.skipUnless(HAS_PDF_DEPS, "Requires reportlab and pypdf")
    def test_helvetica_fallback_preserves_two_page_layout(self):
        orig_register = gr.register_fonts
        try:
            gr.register_fonts = lambda: {
                "regular": "Helvetica",
                "bold": "Helvetica-Bold",
                "italic": "Helvetica-Oblique",
            }
            with tempfile.TemporaryDirectory() as tmp_dir:
                fallback_pdf = Path(tmp_dir) / "fallback.pdf"
                metrics = gr.generate_pdf(fallback_pdf)
                self.assertEqual(metrics["pages"], 2)
                reader = PdfReader(str(fallback_pdf))
                self.assertEqual(len(reader.pages), 2)
                first_line = next(line.strip() for line in reader.pages[0].extract_text().splitlines() if line.strip())
                self.assertEqual(first_line, "Shubhankar Thapliyal")
        finally:
            gr.register_fonts = orig_register


if __name__ == "__main__":
    unittest.main()
