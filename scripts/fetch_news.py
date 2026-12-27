#!/usr/bin/env python3
"""
Dainik Aayam — Automated Official Primary-Source News Fetcher (₹0/month)
Fetches up to DAILY_LIMIT (default: 20) items/day from official Indian sources ONLY:
- Press Information Bureau (PIB India) RSS
- Reserve Bank of India (RBI) Press Releases RSS
Zero external news agencies or copyrighted media outlets.
Appends deduplicated entries to public/data/news.json (never deletes old items).
"""

import datetime
import hashlib
import html
import json
import os
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "public" / "data" / "news.json"
DAILY_LIMIT = int(os.environ.get("DAILY_LIMIT", "20"))
USER_AGENT = "DainikAayamBot/1.0 (+https://dainikaayam.com/)"

# Official primary-source RSS feeds ONLY
FEEDS = [
    {
        "name": "PIB India (Hindi)",
        "url": "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=2&Regid=3",
        "default_category": "governance",
        "default_label": "भारत",
    },
    {
        "name": "PIB India (English)",
        "url": "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
        "default_category": "governance",
        "default_label": "भारत",
    },
    {
        "name": "Reserve Bank of India (RBI)",
        "url": "https://www.rbi.org.in/pressreleases_rss.xml",
        "default_category": "economy",
        "default_label": "अर्थव्यवस्था",
    },
]

CATEGORY_KEYWORDS = [
    ("economy", "अर्थव्यवस्था", ["rbi", "repo", "inflation", "gdp", "tax", "gst", "budget", "bank", "rupee", "finance", "बैंक", "अर्थ", "कर", "जीएसटी", "बजट", "मुद्रास्फीति"]),
    ("law", "न्यायालय व कानून", ["court", "supreme", "high court", "act", "bill", "constitution", "tribunal", "legal", "न्यायालय", "कानून", "संविधान", "विधेयक", "अधिनियम"]),
    ("science", "विज्ञान व तकनीक", ["isro", "space", "satellite", "ai", "digital", "research", "tech", "science", "इसरो", "अंतरिक्ष", "उपग्रह", "विज्ञान", "तकनीक", "डिजिटल"]),
    ("global", "विश्व", ["un ", "wto", "summit", "bilateral", "treaty", "embassy", "foreign", "global", "विश्व", "कूटनीति", "समझौता", "विदेश"]),
]


def clean_text(raw: str) -> str:
    if not raw:
        return ""
    text = html.unescape(raw)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def detect_category(title: str, summary: str, default_cat: str, default_label: str):
    hay = f"{title} {summary}".lower()
    for cat, label, words in CATEGORY_KEYWORDS:
        if any(w in hay for w in words):
            return cat, label
    return default_cat, default_label


def fetch_xml(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read()


def parse_feed(feed_cfg: dict) -> list[dict]:
    items = []
    try:
        raw = fetch_xml(feed_cfg["url"])
        root = ET.fromstring(raw)
    except Exception as exc:
        print(f"[WARN] Failed to fetch {feed_cfg['name']}: {exc}")
        return items

    for el in root.findall(".//item"):
        title = clean_text(el.findtext("title", ""))
        link = clean_text(el.findtext("link", ""))
        desc = clean_text(el.findtext("description", ""))
        pub_raw = clean_text(el.findtext("pubDate", ""))
        if not title or not link:
            continue
        item_id = hashlib.sha256(link.encode("utf-8")).hexdigest()[:12]
        cat, label = detect_category(
            title, desc, feed_cfg["default_category"], feed_cfg["default_label"]
        )
        excerpt = (desc[:220].rsplit(" ", 1)[0] + "…") if len(desc) > 220 else desc
        today_iso = datetime.date.today().isoformat()
        items.append(
            {
                "id": item_id,
                "title": title,
                "excerpt": excerpt or f"आधिकारिक स्रोत ({feed_cfg['name']}) द्वारा जारी ताज़ा सूचना।",
                "source_name": feed_cfg["name"],
                "source_url": link,
                "category": cat,
                "category_label": label,
                "date": today_iso,
                "published_raw": pub_raw,
            }
        )
    return items


def rewrite_in_hindi_with_groq(item: dict, api_key: str) -> dict:
    """Rewrite official source item into crisp, original Hindi headline + summary via Groq API."""
    prompt = (
        "You are a senior Hindi news editor for Dainik Aayam (India-focused news publication). "
        "Rewrite the following official government/regulatory press release into a crisp, neutral, "
        "factual Hindi news headline and a 2-sentence Hindi summary. "
        "Never copy any external media outlet or invent facts. Cite the official source naturally if helpful.\n\n"
        f"Source: {item['source_name']}\n"
        f"Original Title: {item['title']}\n"
        f"Original Details: {item['excerpt']}\n\n"
        'Respond strictly in valid JSON: {"title": "...", "excerpt": "..."}'
    )
    models_to_try = [
        os.environ.get("GROQ_MODEL", "llama-3.1-8b-instant"),
        "llama-3.3-70b-versatile",
        "gemma2-9b-it",
        "mixtral-8x7b-32768",
    ]
    for model_name in models_to_try:
        payload = {
            "model": model_name,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
        }
        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
                "User-Agent": USER_AGENT,
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            content = body["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            hi_title = clean_text(parsed.get("title", ""))
            hi_excerpt = clean_text(parsed.get("excerpt", ""))
            if hi_title and hi_excerpt:
                item["title"] = hi_title
                item["excerpt"] = hi_excerpt
                item["ai_rewritten"] = True
                time.sleep(2.0)  # Gentle pacing for free-tier rate limits
                return item
        except Exception as exc:
            print(f"[WARN] Groq ({model_name}) failed for {item['id']}: {exc}")
            time.sleep(1.0)
    return item


def main():
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    if DATA_FILE.exists():
        try:
            existing = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        except Exception:
            existing = {"articles": []}
    else:
        existing = {"articles": []}

    existing_articles = existing.get("articles", [])
    seen_ids = {a.get("id") for a in existing_articles}
    today_iso = datetime.date.today().isoformat()
    today_count = sum(1 for a in existing_articles if a.get("date") == today_iso)
    if DAILY_LIMIT > 0:
        remaining = max(0, DAILY_LIMIT - today_count)
        max_per_run = int(os.environ.get("MAX_PER_RUN", str(DAILY_LIMIT)))
        target_count = min(remaining, max_per_run)
        print(f"[INFO] Today ({today_iso}) count: {today_count}/{DAILY_LIMIT}. Remaining: {remaining}. Target this run: {target_count}")
        if target_count == 0:
            print("[INFO] Daily limit reached. Skipping new additions.")
            return
    else:
        target_count = int(os.environ.get("MAX_PER_RUN", "1"))
        print(f"[INFO] Today ({today_iso}) count: {today_count} (no daily cap). Target this run: {target_count}")

    new_items = []
    for feed in FEEDS:
        for item in parse_feed(feed):
            if item["id"] in seen_ids:
                continue
            seen_ids.add(item["id"])
            new_items.append(item)
            if len(new_items) >= target_count:
                break
        if len(new_items) >= target_count:
            break

    if not new_items:
        print("[INFO] No new unique items found.")
        return

    groq_key = os.environ.get("GROQ_API_KEY", "").strip()
    if groq_key:
        print(f"[INFO] Rewriting {len(new_items)} items into crisp Hindi via Groq API...")
        new_items = [rewrite_in_hindi_with_groq(item, groq_key) for item in new_items]
    else:
        print("[INFO] GROQ_API_KEY not set — saving raw official-source items.")

    merged = new_items + existing_articles
    payload = {
        "updated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "daily_limit": DAILY_LIMIT,
        "total_articles": len(merged),
        "articles": merged,
    }
    DATA_FILE.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[OK] Added {len(new_items)} new official-source stories. Total: {len(merged)}")


if __name__ == "__main__":
    main()
