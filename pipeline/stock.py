"""Latar foto/video stok dari Pexels (gratis, boleh untuk konten komersial).

Butuh API key gratis: https://www.pexels.com/api/  -> simpan di file `.env`:
    PEXELS_API_KEY=xxxxxxxx
Tanpa key, latar stok diganti otomatis dengan latar motion grafik.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://api.pexels.com"
UA = "podcast-factory-auto-edit/1.0"


def api_key(root: Path) -> str | None:
    if os.environ.get("PEXELS_API_KEY"):
        return os.environ["PEXELS_API_KEY"].strip()
    env = root / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("PEXELS_API_KEY="):
                return line.split("=", 1)[1].strip().strip('"') or None
    return None


def _get(url: str, key: str) -> dict:
    req = urllib.request.Request(url, headers={"Authorization": key, "User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def _download(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
        while chunk := r.read(1 << 20):
            f.write(chunk)


def _slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:40]


def _pick_video(key: str, query: str, need: float, used: set) -> dict | None:
    q = urllib.parse.urlencode({"query": query, "orientation": "portrait", "per_page": 15, "size": "medium"})
    for v in _get(f"{API}/videos/search?{q}", key).get("videos", []):
        if v["id"] in used or v.get("duration", 0) < min(need, 6):
            continue
        files = [f for f in v.get("video_files", []) if f.get("file_type") == "video/mp4" and f.get("width") and f.get("height")]
        files = [f for f in files if f["height"] >= f["width"] and f["width"] >= 720] or files
        if not files:
            continue
        files.sort(key=lambda f: abs(f["width"] - 1080))
        return {"id": v["id"], "url": files[0]["link"], "duration": v.get("duration", need), "credit": v.get("user", {}).get("name", ""), "page": v.get("url", "")}
    return None


def _pick_photo(key: str, query: str, used: set) -> dict | None:
    q = urllib.parse.urlencode({"query": query, "orientation": "portrait", "per_page": 15})
    for p in _get(f"{API}/v1/search?{q}", key).get("photos", []):
        if p["id"] in used:
            continue
        return {"id": p["id"], "url": p["src"].get("large2x") or p["src"]["original"], "credit": p.get("photographer", ""), "page": p.get("url", "")}
    return None


def resolve(root: Path, job: str, items: list[dict]) -> tuple[list[dict], list[str]]:
    """Ubah entri plan.backgrounds yang punya `query` menjadi file lokal di public/work/<job>/bg/."""
    warns: list[str] = []
    bg_dir = root / "public" / "work" / job / "bg"
    cache_file = bg_dir / "cache.json"
    cache = json.loads(cache_file.read_text(encoding="utf-8")) if cache_file.exists() else {}
    key = api_key(root)
    used: set = {c["id"] for c in cache.values()}
    out: list[dict] = []
    for i, it in enumerate(items):
        if not it.get("query"):
            out.append(it)
            continue
        need = it["end"] - it["start"]
        media = it.get("media", "video")
        ck = f"{media}|{it['query']}|{need:.1f}"
        if ck not in cache:
            if not key:
                warns.append(f"background[{i}] '{it['query']}': belum ada PEXELS_API_KEY di .env → pakai motion '{it.get('fallback', 'neon')}'")
                out.append({"start": it["start"], "end": it["end"], "motion": it.get("fallback", "neon")})
                continue
            bg_dir.mkdir(parents=True, exist_ok=True)
            try:
                pick = _pick_video(key, it["query"], need, used) if media == "video" else None
                kind = "video" if pick else "image"
                if not pick:
                    pick = _pick_photo(key, it["query"], used)
                if not pick:
                    raise RuntimeError("tidak ada hasil")
            except Exception as e:  # noqa: BLE001
                warns.append(f"background[{i}] '{it['query']}': gagal cari di Pexels ({e}) → pakai motion")
                out.append({"start": it["start"], "end": it["end"], "motion": it.get("fallback", "neon")})
                continue
            name = f"{i:02d}-{_slug(it['query'])}"
            raw = bg_dir / f"{name}.src"
            print(f"  unduh latar {kind}: '{it['query']}' (Pexels #{pick['id']})")
            _download(pick["url"], raw)
            if kind == "video":
                dest = bg_dir / f"{name}.mp4"
                dur = min(float(pick["duration"]), need + 1.0)
                vf = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,format=yuv420p"
                ok = subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-t", f"{dur:.2f}", "-vf", vf, "-an",
                                     "-c:v", "h264_nvenc", "-cq", "24", "-g", "30", "-bf", "0", str(dest)]).returncode == 0
                if not ok:
                    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-t", f"{dur:.2f}", "-vf", vf, "-an",
                                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-g", "30", str(dest)], check=True)
            else:
                dest = bg_dir / f"{name}.jpg"
                dur = need
                subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-vf",
                                "scale=1188:2112:force_original_aspect_ratio=increase,crop=1188:2112", "-q:v", "3", str(dest)], check=True)
            raw.unlink(missing_ok=True)
            used.add(pick["id"])
            cache[ck] = {"id": pick["id"], "file": dest.name, "kind": kind, "dur": round(dur, 2),
                         "credit": pick["credit"], "page": pick["page"]}
            cache_file.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
        c = cache[ck]
        out.append({"start": it["start"], "end": it["end"], "src": f"work/{job}/bg/{c['file']}", "kind": c["kind"],
                    "dur": c["dur"], "dim": it.get("dim", 0.3)})
    if cache:
        lines = [f"{v['file']}: {v['credit']} — {v['page']}" for v in cache.values()]
        (bg_dir / "credits.txt").write_text("Latar dari Pexels (pexels.com)\n" + "\n".join(lines) + "\n", encoding="utf-8")
    return out, warns
