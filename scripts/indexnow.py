#!/usr/bin/env python3
"""Tell IndexNow search engines (Bing, Yandex, Seznam, Naver...) which pages changed.

Run it AFTER a push is live. Google does not use IndexNow.
  python3 scripts/indexnow.py                     pages with today's <lastmod> in sitemap.xml
  python3 scripts/indexnow.py --since 2026-12-16  pages changed on or after a date
  python3 scripts/indexnow.py --all               every page in the sitemap
  python3 scripts/indexnow.py URL [URL ...]       only these pages
Add --dry-run to list the pages without sending anything.
The key is public by design: it must stay readable at https://samamatahir.com/<key>.txt
"""
import argparse
import datetime
import json
import os
import subprocess
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
HOST = "samamatahir.com"
KEY = "70a17838441e5a276e95a83aff039f66"
KEY_URL = f"https://{HOST}/{KEY}.txt"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}


def request(url, data=None):
    # curl uses the system certificates; python.org's Python on macOS has none by default.
    cmd = ["curl", "-sS", "--max-time", "30", "-w", "\n%{http_code}", url]
    if data is not None:
        cmd += ["-H", "Content-Type: application/json; charset=utf-8", "--data-binary", "@-"]
    r = subprocess.run(cmd, input=data, capture_output=True)
    if r.returncode:
        sys.exit("curl failed: " + r.stderr.decode("utf-8", "replace").strip())
    body, status = r.stdout.decode("utf-8", "replace").rsplit("\n", 1)
    return int(status), body


def main():
    p = argparse.ArgumentParser(description="Submit changed pages to IndexNow")
    p.add_argument("urls", nargs="*")
    p.add_argument("--since", default=datetime.date.today().isoformat())
    p.add_argument("--all", action="store_true")
    p.add_argument("--dry-run", action="store_true")
    a = p.parse_args()

    urls = a.urls
    if not urls:
        tree = ET.parse(os.path.join(ROOT, "sitemap.xml"))
        for u in tree.getroot().findall("s:url", NS):
            if a.all or u.findtext("s:lastmod", "", NS) >= a.since:
                urls.append(u.findtext("s:loc", "", NS).strip())
    wrong = [u for u in urls if not u.startswith(f"https://{HOST}/")]
    if wrong:
        sys.exit(f"Not on {HOST}: {wrong}")
    if not urls:
        sys.exit("No pages to submit (nothing in sitemap.xml has that date).")
    print("\n".join(urls))
    if a.dry_run:
        print(f"{len(urls)} page(s), nothing sent")
        return

    status, body = request(KEY_URL)
    if status != 200 or body.strip() != KEY:
        sys.exit(f"Key file not live yet at {KEY_URL} (HTTP {status}). Push first, then retry.")
    payload = {"host": HOST, "key": KEY, "keyLocation": KEY_URL, "urlList": urls}
    status, body = request("https://api.indexnow.org/indexnow", json.dumps(payload).encode())
    print(f"{len(urls)} page(s) sent, HTTP {status} {body}".strip())
    if status not in (200, 202):
        sys.exit(1)


if __name__ == "__main__":
    main()
