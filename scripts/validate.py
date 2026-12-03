#!/usr/bin/env python3
"""
BayStay automated site & data validator.
Exits with status 0 if all checks pass, or 1 with a detailed report of issues.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
LISTINGS_PATH = ROOT / "data" / "listings.json"
COMMON_JS_PATH = ROOT / "assets" / "common.js"

FORBIDDEN_SNIPPETS = [
    "baystay.example",
    "層級高於精選卡片",
    "站內可掛",
    "廣州尚無上架住宿",
    "佔位價",
]

BAD_IMAGE_EXTS = (".djvu", ".pdf", ".ogv", ".webm", ".tif", ".tiff")


def main() -> int:
    errors: list[str] = []

    # 1. Load and validate data/listings.json
    if not LISTINGS_PATH.exists():
        errors.append("Missing data/listings.json")
        return report(errors)

    data = json.loads(LISTINGS_PATH.read_text(encoding="utf-8"))
    site = data.get("site", {})
    listings = data.get("listings", [])

    if "draft_note" in site:
        errors.append("data/listings.json exposes internal site.draft_note")
    if site.get("listing_count") != len(listings):
        errors.append(f"site.listing_count ({site.get('listing_count')}) != len(listings) ({len(listings)})")

    common_js = COMMON_JS_PATH.read_text(encoding="utf-8")
    chip_keys = set(re.findall(r'key:\s*"([^"]+)"', common_js))
    cache_match = re.search(r'const CACHE_V = "([^"]+)"', common_js)
    cache_v = cache_match.group(1) if cache_match else ""
    if not cache_v:
        errors.append("Could not find CACHE_V in assets/common.js")

    seen_ids: set[str] = set()
    published_ids: set[str] = set()

    for idx, item in enumerate(listings):
        lid = item.get("id", f"<index {idx}>")
        if lid in seen_ids:
            errors.append(f"Duplicate listing id: {lid}")
        seen_ids.add(lid)

        if item.get("status") != "published":
            errors.append(f"Non-published item leaked into data/listings.json: {lid} ({item.get('status')})")
        published_ids.add(lid)

        if "cover_image" in item:
            errors.append(f"Redundant cover_image field present in {lid}")

        for req in ("name_zh", "city", "city_key", "country", "region", "booking_url"):
            if not item.get(req):
                errors.append(f"Listing {lid} missing required field: {req}")

        tier = item.get("price_tier")
        if tier not in (1, 2, 3, 4, 5):
            errors.append(f"Listing {lid} has out-of-range price_tier: {tier}")

        ck = item.get("city_key")
        if ck and ck not in chip_keys:
            errors.append(f"Listing {lid} city_key '{ck}' is not in CITY_CHIPS")

        img = str(item.get("image_url") or "")
        if img:
            if img.startswith("http://"):
                errors.append(f"Listing {lid} uses insecure http:// image_url: {img}")
            clean_img = img.split("?")[0].lower()
            if clean_img.endswith(BAD_IMAGE_EXTS):
                errors.append(f"Listing {lid} has unsupported image extension: {img}")

        burl = str(item.get("booking_url") or "")
        if burl and not burl.startswith("https://"):
            errors.append(f"Listing {lid} booking_url is not https://: {burl}")

    # 2. Check all feature HTML files are registered in FEATURES_LIST
    feature_files = sorted((ROOT / "features").glob("*.html"))
    registered_slugs = set(re.findall(r'slug:\s*"([^"]+)"', common_js))
    for fpath in feature_files:
        if fpath.name not in registered_slugs:
            errors.append(f"Orphan feature article not in FEATURES_LIST: features/{fpath.name}")
    for slug in registered_slugs:
        if not (ROOT / "features" / slug).exists():
            errors.append(f"FEATURES_LIST references missing file: features/{slug}")

    # 3. Validate all HTML files
    html_files = sorted(ROOT.glob("*.html")) + feature_files
    for html_path in html_files:
        rel = html_path.relative_to(ROOT)
        text = html_path.read_text(encoding="utf-8")

        if '<meta name="description"' not in text:
            errors.append(f"{rel}: missing <meta name=\"description\">")
        if 'rel="icon"' not in text:
            errors.append(f"{rel}: missing favicon link")
        if cache_v and f"style.css?v={cache_v}" not in text:
            errors.append(f"{rel}: stylesheet cache version does not match CACHE_V ({cache_v})")

        for bad in FORBIDDEN_SNIPPETS:
            if bad in text:
                errors.append(f"{rel}: contains forbidden/placeholder snippet '{bad}'")

        # Check listing.html?id=... references
        for lid in re.findall(r"listing\.html\?id=([a-z0-9-]+)", text):
            if lid not in published_ids:
                errors.append(f"{rel}: broken listing link id={lid}")

        # Check local href / src / srcset targets exist (outside inline <script> blocks)
        html_no_scripts = re.sub(r"<script\b[^>]*>.*?</script>", "", text, flags=re.S | re.I)
        for attr, val in re.findall(r'(href|src|srcset)="([^"]+)"', html_no_scripts):
            target = val.strip().split(" ")[0]
            if not target or target.startswith(("http://", "https://", "#", "mailto:", "tel:", "data:")):
                continue
            target_clean = unquote(target.split("?")[0].split("#")[0])
            if not target_clean:
                continue
            resolved = (html_path.parent / target_clean).resolve()
            if not resolved.exists():
                errors.append(f"{rel}: broken local {attr}=\"{val}\" -> {resolved}")

    # 4. Check SEO files
    for seo_file in ("sitemap.xml", "robots.txt", "404.html", "assets/favicon.svg"):
        if not (ROOT / seo_file).exists():
            errors.append(f"Missing required file: {seo_file}")

    return report(errors, len(published_ids), len(html_files))


def report(errors: list[str], listing_count: int = 0, html_count: int = 0) -> int:
    if errors:
        print(f"VALIDATION FAILED ({len(errors)} issue(s)):", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print(f"VALIDATION PASSED: {listing_count} published listings, {html_count} HTML pages verified.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
