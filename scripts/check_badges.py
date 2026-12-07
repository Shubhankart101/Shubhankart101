"""Fail the stats workflow when a generated README badge would render as "404 badge not found"."""

import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BADGE_URL = re.compile(r'https://img\.shields\.io/[^\s"\'<>)]+')


def find_badge_urls(text):
    seen = []
    for url in BADGE_URL.findall(text):
        if url not in seen:
            seen.append(url)
    return seen


def badge_status(url, timeout=10):
    request = urllib.request.Request(url, headers={"User-Agent": "profile-badge-check"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code


def find_broken_badges(text, fetch_status=badge_status, workers=12):
    urls = find_badge_urls(text)

    def check(url):
        try:
            return url, fetch_status(url)
        except OSError as error:
            # Network trouble must not block the refresh; only a definite 404 is a bad badge.
            print(f"warning: could not check {url}: {error}", file=sys.stderr)
            return url, None

    # Badges are independent network calls, so check them concurrently (map keeps README order).
    with ThreadPoolExecutor(max_workers=workers) as pool:
        results = list(pool.map(check, urls))
    return [url for url, status in results if status == 404]


def main(path="README.md"):
    broken = find_broken_badges(Path(path).read_text(encoding="utf-8"))
    for url in broken:
        print(f"broken badge: {url}", file=sys.stderr)
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
