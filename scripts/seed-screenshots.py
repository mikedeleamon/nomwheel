"""Fill a simulator install with tidy demo data for App Store screenshots.

Usage (quit the app in the simulator first, so it doesn't overwrite the data):
    python3 scripts/seed-screenshots.py <simulator-udid> [bundle-id]

Writes spots, history, settings and location into the app's kv store (expo-sqlite).
All place names are made up. Then launch the app and take the screenshots in
docs/app-store/screenshots.md.
"""

import json
import sqlite3
import subprocess
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

udid = sys.argv[1] if len(sys.argv) > 1 else sys.exit(__doc__)
bundle = sys.argv[2] if len(sys.argv) > 2 else "com.ojostudio.nomwheel"
container = subprocess.check_output(["xcrun", "simctl", "get_app_container", udid, bundle, "data"], text=True).strip()
db = Path(container) / "Documents" / "SQLite" / "ExpoSQLiteStorage"

now = datetime.now(timezone.utc).replace(hour=1, minute=30, second=0, microsecond=0)
iso = lambda d: d.isoformat(timespec="milliseconds").replace("+00:00", "Z")
HERE = (37.7793, -122.4193)  # San Francisco Civic Center

# (name, type, cuisines, price, modes, (dlat, dlng) offset from HERE, favorite)
SPOTS = [
    ("Casa Lupita", "place", ["mexican"], 1, ["dineIn", "takeout", "delivery"], (0.004, 0.002), True),
    ("Noodle Lab", "place", ["ramen"], 2, ["dineIn", "takeout"], (-0.003, 0.006), True),
    ("Basil & Brick", "place", ["pizza", "italian"], 2, ["dineIn", "delivery"], (0.009, -0.004), True),
    ("Golden Lotus", "place", ["thai"], 2, ["dineIn", "takeout", "delivery"], (0.012, 0.010), True),
    ("Harbor & Vine", "place", ["seafood"], 4, ["dineIn"], (0.030, 0.015), True),
    ("Seoul Kitchen", "place", ["korean"], 2, ["dineIn", "takeout"], (-0.014, -0.008), True),
    ("Little Pho House", "place", ["vietnamese"], 1, ["dineIn", "takeout", "delivery"], (0.006, -0.011), False),
    ("Sushi", "cuisine", ["sushi"], None, ["dineIn", "takeout", "delivery"], None, True),
    ("Indian", "cuisine", ["indian"], None, ["dineIn", "takeout", "delivery"], None, False),
    ("Cook pasta night", "home", ["italian"], None, ["home"], None, True),
    ("Breakfast for dinner", "home", ["breakfast"], None, ["home"], None, True),
    ("Leftovers", "home", [], None, ["home"], None, False),
]

spots = []
for i, (name, kind, cuisines, price, modes, off, fav) in enumerate(SPOTS):
    created = iso(now - timedelta(days=40 - i))
    s = {
        "id": str(uuid.uuid4()),
        "name": name,
        "type": kind,
        "cuisines": cuisines,
        "modes": modes,
        "favorite": fav,
        "learnedWeight": 1.0,
        "timesPicked": 0,
        "timesRejected": 0,
        "createdAt": created,
        "updatedAt": created,
    }
    if price:
        s["price"] = price
    if off:
        s["lat"], s["lng"] = round(HERE[0] + off[0], 6), round(HERE[1] + off[1], 6)
        s["address"] = f"{100 + i * 37} Example St, San Francisco, CA"
    spots.append(s)
by_name = {s["name"]: s for s in spots}

# (days before yesterday, local hour, picked, rejected names, mode label, final)
HISTORY = [
    (0, 19, "Golden Lotus", ["Noodle Lab"], "Date night", False),
    (1, 18, "Cook pasta night", [], "Lazy Sunday", False),
    (3, 20, "Casa Lupita", ["Seoul Kitchen", "Basil & Brick"], "Quick spin", False),
    (5, 12, "Little Pho House", [], "Cheap & quick", False),
    (8, 19, "Harbor & Vine", ["Sushi", "Golden Lotus", "Noodle Lab"], "Celebrate", True),
    (12, 18, "Basil & Brick", [], "Quick spin", False),
]
entries = []
for days, hour, picked, rejected, label, final in HISTORY:
    spot = by_name[picked]
    # Local evening (or lunch) time, `days` before yesterday, so nothing lands in the future.
    local = (datetime.now() - timedelta(days=days + 1)).replace(hour=hour, minute=5, second=0, microsecond=0)
    at = local.astimezone(timezone.utc)
    entries.append({
        "id": str(uuid.uuid4()),
        "spotId": spot["id"],
        "spotName": picked,
        "spotType": spot["type"],
        "cuisines": spot["cuisines"],
        "modeLabel": label,
        "rejected": rejected,
        "final": final,
        "only": False,
        "at": iso(at),
    })
    spot["timesPicked"] += 1
    spot["lastPickedAt"] = spot.get("lastPickedAt") or iso(at)
    for r in rejected:
        by_name[r]["timesRejected"] += 1

settings = {
    "theme": "light", "look": "gumball", "sound": True, "haptics": True, "spinLength": "dramatic", "units": "mi",
    "surprise": False, "usualSpin": "quick", "widgetPreset": "date", "onboarded": True,
}
location = {"here": {"lat": HERE[0], "lng": HERE[1]}, "updatedAt": int(datetime.now().timestamp() * 1000)}

wrap = lambda state: json.dumps({"state": state, "version": 1})
con = sqlite3.connect(db)
con.execute("CREATE TABLE IF NOT EXISTS storage (key TEXT PRIMARY KEY NOT NULL, value TEXT)")
for key, state in [("spots", {"spots": spots}), ("history", {"entries": entries}), ("settings", settings), ("location", location)]:
    con.execute("INSERT OR REPLACE INTO storage (key, value) VALUES (?, ?)", (f"nomwheel.{key}", wrap(state)))
con.commit()
con.close()
print(f"Seeded {len(spots)} spots and {len(entries)} history entries into {db}")
