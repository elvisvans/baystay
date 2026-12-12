#!/usr/bin/env python3
"""
BayStay build script:
1. Reads source/listings.source.json (master catalog including drafts).
2. Outputs published-only, normalized, lean data/listings.json.
3. Generates sitemap.xml and robots.txt for GitHub Pages.
"""

from __future__ import annotations

import json
import os
from datetime import date
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
SOURCE_FILE = ROOT / "source" / "listings.source.json"
OUT_FILE = ROOT / "data" / "listings.json"
BASE_URL = "https://elvisvans.github.io/baystay"

TAG_SYNONYMS = {
    "豪華": "奢華",
    "海灘": "沙灘",
    "海邊": "沙灘",
    "市中心": "市區",
    "城市": "市區",
    "家庭": "親子",
    "設計酒店": "設計",
    "和風": "日式",
    "園林": "花園",
}

STRIP_FIELDS = {"cover_image", "source", "image_source", "image_source_url"}


def normalize_tags(tags: list[str] | None) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for raw in tags or []:
        t = TAG_SYNONYMS.get(str(raw).strip(), str(raw).strip())
        if t and t not in seen:
            seen.add(t)
            out.append(t)
    return out


def build_listings() -> int:
    with SOURCE_FILE.open("r", encoding="utf-8") as f:
        src = json.load(f)

    raw_listings = src.get("listings", [])
    published = []
    for item in raw_listings:
        if item.get("status") != "published":
            continue
        clean = {k: v for k, v in item.items() if k not in STRIP_FIELDS}
        clean["tags"] = normalize_tags(clean.get("tags"))
        # Clean empty fallback string to save bytes
        if not clean.get("booking_url_fallback"):
            clean.pop("booking_url_fallback", None)
        published.append(clean)

    site_src = src.get("site", {})
    site_out = {
        "name_zh": site_src.get("name_zh", "灣宿指南"),
        "name_en": site_src.get("name_en", "BayStay"),
        "tagline_zh": site_src.get("tagline_zh", "大灣區出發，亞洲度假村與酒店一頁揀清"),
        "tagline_en": site_src.get("tagline_en", "GBA-first resort & hotel picks across Asia"),
        "locale_primary": site_src.get("locale_primary", "zh-Hant"),
        "non_gaming_only": bool(site_src.get("non_gaming_only", False)),
        "updated": site_src.get("updated", date.today().isoformat()),
        "listing_count": len(published),
    }

    out_payload = {"site": site_out, "listings": published}
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with OUT_FILE.open("w", encoding="utf-8", newline="\n") as f:
        json.dump(out_payload, f, ensure_ascii=False, separators=(",", ":"))

    return len(published)


def build_sitemap_and_robots() -> int:
    today = date.today().isoformat()
    urls: list[tuple[str, str, str]] = [
        (f"{BASE_URL}/", "1.0", "daily"),
        (f"{BASE_URL}/listings.html", "0.9", "daily"),
        (f"{BASE_URL}/food.html", "0.8", "weekly"),
        (f"{BASE_URL}/features.html", "0.8", "weekly"),
        (f"{BASE_URL}/partner.html", "0.5", "monthly"),
        (f"{BASE_URL}/about.html", "0.5", "monthly"),
    ]

    features_dir = ROOT / "features"
    if features_dir.is_dir():
        for html_file in sorted(features_dir.glob("*.html"), reverse=True):
            urls.append((f"{BASE_URL}/features/{quote(html_file.name)}", "0.8", "monthly"))

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for loc, priority, changefreq in urls:
        lines.append("  <url>")
        lines.append(f"    <loc>{loc}</loc>")
        lines.append(f"    <lastmod>{today}</lastmod>")
        lines.append(f"    <changefreq>{changefreq}</changefreq>")
        lines.append(f"    <priority>{priority}</priority>")
        lines.append("  </url>")
    lines.append("</urlset>")

    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8")
    (ROOT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {BASE_URL}/sitemap.xml\n",
        encoding="utf-8",
    )
    return len(urls)


if __name__ == "__main__":
    count = build_listings()
    url_count = build_sitemap_and_robots()
    out_kb = os.path.getsize(OUT_FILE) / 1024
    print(f"Built {OUT_FILE.relative_to(ROOT)}: {count} published listings ({out_kb:.1f} KB)")
    print(f"Generated sitemap.xml ({url_count} URLs) and robots.txt")
