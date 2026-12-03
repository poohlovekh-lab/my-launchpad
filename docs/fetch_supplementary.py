#!/usr/bin/env python3
"""Fetch supplementary references named by the official build prompt (not in the primary URL list)
and merge them into docs/source-lock.json under the "supplementary" key."""
import hashlib
import json
import os
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

URLS = [
    "https://docs.ammora.org/launchpad/start-local.mjs",
    "https://docs.ammora.org/launchpad/README.md",
    "https://docs.ammora.org/demos/launchpad.html",
]

BASE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(BASE, "sources")
LOCK = os.path.join(BASE, "source-lock.json")
UA = "Mozilla/5.0 (compatible; ammora-launchpad-source-lock/1.0)"

with open(LOCK, encoding="utf-8") as f:
    lock = json.load(f)

entries = []
for url in URLS:
    rel = url.split("docs.ammora.org/", 1)[1]
    dest = os.path.join(OUT_DIR, rel)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    entry = {
        "url": url,
        "path": os.path.relpath(dest, BASE),
        "fetched_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            body = resp.read()
            entry.update(
                http_status=resp.status,
                final_url=resp.geturl(),
                content_type=resp.headers.get("Content-Type"),
                bytes=len(body),
                sha256=hashlib.sha256(body).hexdigest(),
                ok=True,
            )
            with open(dest, "wb") as f:
                f.write(body)
    except urllib.error.HTTPError as e:
        body = e.read() or b""
        entry.update(http_status=e.code, final_url=e.geturl(), bytes=len(body),
                     sha256=hashlib.sha256(body).hexdigest(), ok=False,
                     error=f"HTTPError {e.code} {e.reason}: {body[:1000].decode('utf-8', 'replace')}")
        with open(dest, "wb") as f:
            f.write(body)
    except Exception as e:  # noqa: BLE001
        entry.update(http_status=None, bytes=0, sha256=None, ok=False,
                     error=f"{type(e).__name__}: {e}")
    entries.append(entry)
    print(f"{entry.get('http_status')} {entry.get('bytes', 0):>7} {rel} {entry.get('error', '')}")
    time.sleep(0.3)

lock["supplementary"] = {
    "note": "Additional references named by the official build prompt (launchpad/start-local.mjs, "
            "launchpad/README.md, demos/launchpad.html). Not part of the 21-item primary list.",
    "files": entries,
}
with open(LOCK, "w", encoding="utf-8") as f:
    json.dump(lock, f, indent=2, ensure_ascii=False)
    f.write("\n")
print(f"\nMerged {sum(1 for e in entries if e.get('ok'))}/{len(entries)} supplementary into {LOCK}")
