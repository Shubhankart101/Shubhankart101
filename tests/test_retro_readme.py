import re
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

from scripts.generate_retro_assets import render_header_svg

ROOT = Path(__file__).resolve().parents[1]
README = (ROOT / "README.md").read_text(encoding="utf-8")


class RetroReadmeTests(unittest.TestCase):
    def test_header_svg_is_safe_and_valid(self):
        svg = render_header_svg()
        ET.fromstring(svg)
        for forbidden in ("<script", "<image", "@import", "href=", "onload", "<foreignObject"):
            self.assertNotIn(forbidden, svg)
        self.assertIn("EVM-1989 TERMINAL", svg)
        self.assertEqual(svg, (ROOT / "assets" / "gh-readme-header.svg").read_text(encoding="utf-8"))

    def test_box_drawing_panels_are_rectangular(self):
        panels = re.findall(r"```text\n(.*?)```", README, re.S)
        framed = [panel for panel in panels if "╔" in panel]
        self.assertGreaterEqual(len(framed), 2)
        for panel in framed:
            widths = {len(line) for line in panel.splitlines() if line[:1] in "╔║╚"}
            self.assertEqual(len(widths), 1, panel)

    def test_boot_log_headings_and_nav_anchors_resolve(self):
        self.assertGreaterEqual(README.count("`[ OK ]`"), 6)
        nav = set(re.findall(r'<a href="#([a-z]+)"><img', README))
        anchors = set(re.findall(r'<a id="([a-z]+)"></a>', README))
        self.assertTrue(nav)
        self.assertEqual(nav - anchors, set())

    def test_static_badges_escape_hyphens_and_underscores(self):
        for url in re.findall(r"https://img\.shields\.io/badge/([^?\"]+)", README):
            parts = re.split(r"(?<!-)-(?!-)", url)
            self.assertIn(len(parts), (2, 3), url)


if __name__ == "__main__":
    unittest.main()
