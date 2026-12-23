"""Footage milik user (foto/video/screenshot) untuk latar & kartu foto.

- `index_footage`  : daftar file + lembar kontak bernomor (supaya Claude bisa melihat isinya).
- `resolve_files`  : salin/konversi file yang dipakai plan ke public/work/<job>/media/.
"""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

IMG = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
VID = {".mp4", ".mov", ".m4v", ".webm", ".mkv"}

# drawtext di Windows butuh path font eksplisit (fontconfig biasanya tidak ada)
_WIN_FONT = Path("C:/Windows/Fonts/arial.ttf")
FONT_OPT = r"fontfile='C\:/Windows/Fonts/arial.ttf':" if _WIN_FONT.exists() else ""


def _probe(path: Path) -> dict:
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                        "stream=width,height:format=duration", "-of", "json", str(path)],
                       capture_output=True, text=True)
    try:
        d = json.loads(r.stdout)
        s = d["streams"][0]
        dur = float(d.get("format", {}).get("duration", 0) or 0)
        return {"w": int(s["width"]), "h": int(s["height"]), "dur": round(dur, 2)}
    except Exception:  # noqa: BLE001
        return {"w": 0, "h": 0, "dur": 0}


def list_files(folder: Path) -> list[Path]:
    if not folder.is_dir():
        return []
    return sorted([p for p in folder.rglob("*") if p.suffix.lower() in IMG | VID and p.is_file()], key=lambda p: str(p).lower())


def index_footage(folder: Path, job_dir: Path) -> list[dict]:
    files = list_files(folder)
    items = []
    thumbs_dir = job_dir / "footage_thumbs"
    thumbs_dir.mkdir(parents=True, exist_ok=True)
    for i, f in enumerate(files, 1):
        kind = "video" if f.suffix.lower() in VID else "image"
        info = _probe(f)
        rel = f.relative_to(folder).as_posix()
        items.append({"no": i, "file": rel, "kind": kind, **info})
        thumb = thumbs_dir / f"{i:03d}.jpg"
        # video: ambil frame di tengah; label nomor + nama file di bawah
        seek = ["-ss", f"{info['dur'] / 2:.2f}"] if kind == "video" and info["dur"] else []
        label = f"{i}. {rel}"[:34].replace(":", "\\:").replace("'", "")
        if kind == "video":
            label += f" ({info['dur']:.0f}s)"
        subprocess.run(["ffmpeg", "-y", "-v", "error", *seek, "-i", str(f), "-frames:v", "1", "-vf",
                        "scale=300:300:force_original_aspect_ratio=decrease,pad=300:340:(ow-iw)/2:0:color=0x222222,"
                        f"drawtext={FONT_OPT}text='{label}':x=6:y=312:fontsize=15:fontcolor=white",
                        str(thumb)])
    (job_dir / "footage.json").write_text(json.dumps({"folder": str(folder), "items": items}, ensure_ascii=False, indent=1), encoding="utf-8")
    if items:
        cols = 5
        sheet = job_dir / "footage_sheet.jpg"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "1", "-i", str(thumbs_dir / "%03d.jpg"),
                        "-vf", f"tile={cols}x{(len(items) + cols - 1) // cols}:padding=6:color=0x111111",
                        "-frames:v", "1", str(sheet)])
    return items


def _slug(s: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()[:50]


def _convert(src: Path, dest: Path, kind: str, fit: str, max_len: float | None, offset: float = 0.0) -> None:
    if kind == "image":
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vf",
                        "scale='min(2160,iw)':'min(2160,ih)':force_original_aspect_ratio=decrease", "-q:v", "2", str(dest)], check=True)
        return
    if fit == "cover":
        vf = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920"
    else:
        vf = "scale=1080:1920:force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2"
    vf += ",fps=30,format=yuv420p"
    t = ["-t", f"{max_len:.2f}"] if max_len else []
    ss = ["-ss", f"{offset:.2f}"] if offset else []
    base = ["ffmpeg", "-y", "-v", "error", *ss, "-i", str(src), *t, "-vf", vf, "-an"]
    if subprocess.run(base + ["-c:v", "h264_nvenc", "-cq", "23", "-g", "30", "-bf", "0", str(dest)]).returncode != 0:
        subprocess.run(base + ["-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-g", "30", str(dest)], check=True)


def resolve_files(root: Path, job: str, folder: Path, items: list[dict], warns: list[str], what: str, kind_key: str = "kind") -> None:
    """Untuk tiap item yang punya `file`: konversi ke public/work/<job>/media/ dan isi `src`, `kind`, `dur`."""
    media_dir = root / "public" / "work" / job / "media"
    for i, it in enumerate(items):
        name = it.get("file")
        if not name:
            continue
        src = folder / name
        if not src.exists():
            raise SystemExit(f"{what}[{i}]: file footage '{name}' tidak ditemukan di {folder}")
        kind = "video" if src.suffix.lower() in VID else "image"
        fit = it.get("fit", "cover")
        ext = ".mp4" if kind == "video" else ".jpg"
        need = (it["end"] - it["start"]) if "end" in it else None
        offset = float(it.get("from", 0) or 0)
        tag = f"-{fit}-{offset:g}-{need:.0f}" if kind == "video" and need else f"-{fit}"
        dest = media_dir / f"{_slug(Path(name).stem)}{tag}{ext}"
        if not dest.exists() or dest.stat().st_mtime < src.stat().st_mtime:
            media_dir.mkdir(parents=True, exist_ok=True)
            print(f"  siapkan footage: {name}")
            _convert(src, dest, kind, fit, (need + 1.0) if (kind == "video" and need) else None, offset)
        it["src"] = f"work/{job}/media/{dest.name}"
        it[kind_key] = kind
        pr = _probe(dest)
        it["mw"], it["mh"] = pr["w"], pr["h"]  # ukuran media (untuk posisi stabilo)
        if kind == "video":
            it["dur"] = pr["dur"] or need
