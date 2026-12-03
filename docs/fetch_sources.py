#!/usr/bin/env python3
"""Fetch Ammora official docs/spec files into docs/sources/ and write docs/source-lock.json."""
import hashlib
import json
import os
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

URLS = [
    "https://docs.ammora.org/llms.txt",
    "https://docs.ammora.org/ai/permissions.md",
    "https://docs.ammora.org/ai/build-launchpad.md",
    "https://docs.ammora.org/ai/launchpad-pages.json",
    "https://docs.ammora.org/ai/launchpad-pages.md",
    "https://docs.ammora.org/ai/launchpad-screens.json",
    "https://docs.ammora.org/ai/launchpad-screens.md",
    "https://docs.ammora.org/ai/launchpad-charts.json",
    "https://docs.ammora.org/ai/launchpad-charts.md",
    "https://docs.ammora.org/ai/launchpad-storage.json",
    "https://docs.ammora.org/ai/launchpad-storage.md",
    "https://docs.ammora.org/ai/launchpad-graduation.json",
    "https://docs.ammora.org/ai/launchpad-graduation.md",
    "https://docs.ammora.org/ai/launchpad-capabilities.json",
    "https://docs.ammora.org/ai/launchpad-capabilities.md",
    "https://docs.ammora.org/examples/manifest.json",
    "https://docs.ammora.org/ai/sdk-quickstart.md",
    "https://docs.ammora.org/ai/launchpad.md",
    "https://docs.ammora.org/ai/fee-sharing.md",
    "https://docs.ammora.org/ai/vesting.md",
    "https://docs.ammora.org/ai/example-setup.md",
]

BASE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(BASE, "sources")
LOCK = os.path.join(BASE, "source-lock.json")
UA = "Mozilla/5.0 (compatible; ammora-launchpad-source-lock/1.0)"


def local_path(url: str) -> str:
    rel = url.split("docs.ammora.org/", 1)[1]
    return os.path.join(OUT_DIR, rel)


entries = []
for url in URLS:
    rel = url.split("docs.ammora.org/", 1)[1]
    dest = local_path(url)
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
            entry["http_status"] = resp.status
            entry["final_url"] = resp.geturl()
            entry["content_type"] = resp.headers.get("Content-Type")
            entry["bytes"] = len(body)
            entry["sha256"] = hashlib.sha256(body).hexdigest()
            entry["ok"] = True
            with open(dest, "wb") as f:
                f.write(body)
    except urllib.error.HTTPError as e:
        body = e.read() or b""
        entry["http_status"] = e.code
        entry["final_url"] = e.geturl()
        entry["bytes"] = len(body)
        entry["sha256"] = hashlib.sha256(body).hexdigest()
        entry["ok"] = False
        entry["error"] = f"HTTPError {e.code} {e.reason}: {body[:1000].decode('utf-8', 'replace')}"
        with open(dest, "wb") as f:
            f.write(body)
    except Exception as e:  # noqa: BLE001
        entry["http_status"] = None
        entry["bytes"] = 0
        entry["sha256"] = None
        entry["ok"] = False
        entry["error"] = f"{type(e).__name__}: {e}"
    entries.append(entry)
    print(f"{entry.get('http_status')} {entry.get('bytes', 0):>7} {rel} {entry.get('error', '')}")
    time.sleep(0.3)

lock = {
    "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "source_host": "docs.ammora.org",
    "note": "Snapshot of Ammora official documentation and specs fetched verbatim. "
            "Hashes are SHA-256 of the saved bytes. Do not edit files under docs/sources/ manually.",
    "count": len(entries),
    "ok_count": sum(1 for e in entries if e.get("ok")),
    "files": entries,
}
with open(LOCK, "w", encoding="utf-8") as f:
    json.dump(lock, f, indent=2, ensure_ascii=False)
    f.write("\n")
print(f"\nWrote {LOCK}: {lock['ok_count']}/{lock['count']} ok")
