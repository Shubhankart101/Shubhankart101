import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.check_badges import find_badge_urls, find_broken_badges

README = """
<img alt="a" src="https://img.shields.io/badge/Synced-2026--12--07-30363D?style=flat" />
![b](https://img.shields.io/badge/Synced-2026-12-07-30363D)
<img src="https://img.shields.io/badge/Synced-2026--12--07-30363D?style=flat" />
"""


class CheckBadgesTests(unittest.TestCase):
    def test_finds_unique_badge_urls(self):
        urls = find_badge_urls(README)
        self.assertEqual(len(urls), 2)
        self.assertTrue(all(url.startswith("https://img.shields.io/badge/") for url in urls))

    def test_reports_only_definite_404s(self):
        def fake_status(url):
            if "2026-12-07" in url:
                return 404
            if "2026--12--07" in url:
                raise OSError("offline")
            return 200

        broken = find_broken_badges(README, fetch_status=fake_status)
        self.assertEqual(broken, ["https://img.shields.io/badge/Synced-2026-12-07-30363D"])


if __name__ == "__main__":
    unittest.main()
