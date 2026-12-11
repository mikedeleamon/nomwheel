"""Check docs/app-store/listing.md against App Store Connect character limits.

Run from the project root:  python3 scripts/check-listing.py
"""

import re
import sys
from pathlib import Path

LISTING = Path(__file__).resolve().parent.parent / "docs" / "app-store" / "listing.md"
text = LISTING.read_text()


def section(title: str) -> str:
    m = re.search(rf"^## {re.escape(title)}.*?\n(.*?)(?=^## |\Z)", text, re.S | re.M)
    if not m:
        sys.exit(f"Missing section: {title}")
    return m.group(1).strip()


def row(field: str) -> str:
    m = re.search(rf"^\| {re.escape(field)} \(\d+\) \| (.*?) \|$", text, re.M)
    if not m:
        sys.exit(f"Missing row: {field}")
    return m.group(1).strip()


checks = [
    ("Name", row("Name"), 30),
    ("Subtitle", row("Subtitle"), 30),
    ("Promotional text", section("Promotional text"), 170),
    ("Keywords", section("Keywords"), 100),
    ("Description", section("Description"), 4000),
]
failed = False
for name, value, limit in checks:
    ok = len(value) <= limit
    failed |= not ok
    print(f"{'ok ' if ok else 'TOO LONG'} {name}: {len(value)}/{limit}")
keywords = section("Keywords")
if ", " in keywords:
    print("note: remove spaces after commas in keywords; they count toward the limit")
sys.exit(1 if failed else 0)
