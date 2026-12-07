"""Fail the stats workflow when a generated README badge would render as "404 badge not found"."""

import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

BADGE_URL = re.compile(r'https://img\.shields\.io/[^\s"\'<>)]+')


def find_badge_urls(text):
    seen = []
    for url in BADGE_URL.findall(text):
        if url not in seen:
            seen.append(url)
    return seen


def badge_status(url, timeout=15):
    request = urllib.request.Request(url, headers={"User-Agent": "profile-badge-check"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status
    except urllib.error.HTTPError as error:
        return error.code


def find_broken_badges(text, fetch_status=badge_status):
    broken = []
    for url in find_badge_urls(text):
        try:
            status = fetch_status(url)
        except OSError as error:
            # Network trouble must not block the refresh; only a definite 404 is a bad badge.
            print(f"warning: could not check {url}: {error}", file=sys.stderr)
            continue
        if status == 404:
            broken.append(url)
    return broken


def main(path="README.md"):
    broken = find_broken_badges(Path(path).read_text(encoding="utf-8"))
    for url in broken:
        print(f"broken badge: {url}", file=sys.stderr)
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))
