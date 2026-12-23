"""Podcast Factory — otomatisasi edit video.

Perintah:
  python pipeline/run.py setup                          # buat SFX & musik sintetis (sekali saja)
  python pipeline/run.py prepare --video X.mp4 [--script X.txt] [--job nama]
  python pipeline/run.py prepare --audio VO.mp3 [--script X.txt] [--job nama]   (mode VO)
  python pipeline/run.py footage --job nama [--dir folder] # daftar + lembar kontak footage latar
  python pipeline/run.py check   --job nama              # validasi plan.json tanpa render
  python pipeline/run.py still   --job nama --t 12.5     # render 1 frame untuk cek cepat
  python pipeline/run.py render  --job nama              # render MP4 final ke output/
  python pipeline/run.py preview --job nama              # lembar kontak dari hasil render
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
# konsol Windows default cp1252 -> paksa UTF-8 supaya teks Indonesia/simbol aman
for _s in (sys.stdout, sys.stderr):
    try:
        _s.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
    except Exception:
        pass

import plan as planmod  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
WORK = PUBLIC / "work"
OUTPUT = ROOT / "output"
NPX = "npx.cmd" if os.name == "nt" else "npx"


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "video"


def cmd_setup(a: argparse.Namespace) -> None:
    import audio_synth

    print("Membuat SFX & musik sintetis...")
    audio_synth.build_all(PUBLIC, force=a.force)
    planmod.lucide_icons(ROOT)
    print("Selesai.")


def cmd_prepare(a: argparse.Namespace) -> None:
    import align
    import matte
    import media

    src = a.audio or a.video
    if not src:
        raise SystemExit("Isi --video (talking head) atau --audio (VO).")
    video = Path(src).resolve()
    if not video.exists():
        raise SystemExit(f"File tidak ditemukan: {video}")
    script = Path(a.script).resolve() if a.script else None
    if script and not script.exists():
        raise SystemExit(f"Script tidak ditemukan: {script}")
    job = a.job or slug(video.stem)
    jd = WORK / job
    t0 = time.time()
    print(f"[1/3] Audio suara  →  public/work/{job}/")
    info = media.prepare_audio(video, jd)
    print(f"[2/3] Timing kata ({'script + ' if script else ''}Whisper)")
    stats = align.run(jd, script, a.model, info["duration"])
    if info.get("audioOnly"):
        print("[3/3] Mode VO: tanpa pembicara di layar (full motion grafik)")
        person = None
    else:
        print("[3/3] Potong badan dari latar (AI)")
        person = matte.run(ROOT, video, jd, info["duration"])
    meta = {"job": job, "source": str(video), "script": str(script) if script else None, **info, **stats, "person": person}
    (jd / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Selesai dalam {time.time() - t0:.0f} dtk. Durasi {info['duration']:.1f} dtk, {stats['sentences']} kalimat.")
    if script and stats["match"] < 0.6:
        print(f"PERINGATAN: hanya {stats['match']:.0%} kata script cocok dengan suara. Script mungkin beda dengan yang diucapkan.")
    print(f"Transkrip: public/work/{job}/transcript.txt")


def cmd_footage(a: argparse.Namespace) -> None:
    import footage

    jd = WORK / a.job
    meta_file = jd / "meta.json"
    if not meta_file.exists():
        raise SystemExit("Jalankan prepare dulu.")
    folder = Path(a.dir).resolve() if a.dir else ROOT / "input" / "footage"
    items = footage.index_footage(folder, jd)
    meta = json.loads(meta_file.read_text(encoding="utf-8"))
    meta["footage_dir"] = str(folder)
    meta_file.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    if not items:
        print(f"Folder footage kosong/tidak ada: {folder}")
        return
    for it in items:
        extra = f", {it['dur']:.1f} dtk" if it["kind"] == "video" else ""
        print(f"  {it['no']:>2}. {it['file']}  ({it['kind']}, {it['w']}x{it['h']}{extra})")
    print(f"Lembar kontak: public/work/{a.job}/footage_sheet.jpg")


def _props(job: str) -> Path:
    props, warns = planmod.build_props(ROOT, job)
    for w in warns:
        print("  ! " + w)
    print(f"  props OK: {len(props['broll'])} B-roll, {len(props['headlines'])} headline, {len(props['sfx'])} SFX, {len(props['zooms'])} zoom")
    return WORK / job / "props.json"


def cmd_check(a: argparse.Namespace) -> None:
    try:
        _props(a.job)
    except planmod.PlanError as e:
        raise SystemExit(f"Plan error: {e}")


def cmd_still(a: argparse.Namespace) -> None:
    props = _props(a.job)
    if a.safe:  # tampilkan area yang tertutup UI TikTok (merah)
        d = json.loads(props.read_text(encoding="utf-8"))
        d["showSafeZones"] = True
        props = props.with_name("props_safe.json")
        props.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
    OUTPUT.mkdir(exist_ok=True)
    out = OUTPUT / f"{a.job}_still_{a.t:.1f}.jpg"
    frame = int(round(a.t * planmod.FPS))
    subprocess.run([NPX, "remotion", "still", "src/index.ts", "Main", str(out), f"--props={props}", f"--frame={frame}", "--log=error"], cwd=ROOT, check=True)
    print(f"Frame: {out}")


def cmd_render(a: argparse.Namespace) -> None:
    try:
        props = _props(a.job)
    except planmod.PlanError as e:
        raise SystemExit(f"Plan error: {e}")
    OUTPUT.mkdir(exist_ok=True)
    out = OUTPUT / f"{a.job}.mp4"
    raw = OUTPUT / f"{a.job}.raw.mp4"
    t0 = time.time()
    cmd = [NPX, "remotion", "render", "src/index.ts", "Main", str(raw), f"--props={props}",
           "--codec=h264", "--crf=19", "--x264-preset=faster", "--audio-bitrate=192k", f"--concurrency={a.concurrency}"]
    print("Render... (PC akan sibuk sebentar)")
    subprocess.run(cmd, cwd=ROOT, check=True)
    # mastering audio: loudness standar reels (-14 LUFS) + cegah clipping; video tidak di-encode ulang
    print("Mastering audio...")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-c:v", "copy",
                    "-af", "loudnorm=I=-14:TP=-1.2:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", str(out)], check=True)
    raw.unlink(missing_ok=True)
    print(f"Selesai dalam {time.time() - t0:.0f} dtk → {out}")


def cmd_preview(a: argparse.Namespace) -> None:
    src = OUTPUT / f"{a.job}.mp4"
    meta = json.loads((WORK / a.job / "meta.json").read_text(encoding="utf-8"))
    fps = min(1.0, 30 / meta["duration"])
    out = OUTPUT / f"{a.job}_preview.jpg"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vf", f"fps={fps:.4f},scale=270:-1,tile=6x5", "-frames:v", "1", str(out)], check=True)
    print(f"Lembar kontak: {out}")


def main() -> None:
    p = argparse.ArgumentParser(description="Podcast Factory auto-edit")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("setup")
    s.add_argument("--force", action="store_true")
    s = sub.add_parser("prepare")
    s.add_argument("--video", help="video talking head")
    s.add_argument("--audio", help="file VO (suara saja) -> mode full motion grafik")
    s.add_argument("--script")
    s.add_argument("--job")
    s.add_argument("--model", default="small", help="model Whisper: tiny/base/small/medium")
    for name in ("check", "render", "preview"):
        s = sub.add_parser(name)
        s.add_argument("--job", required=True)
        if name == "render":
            s.add_argument("--concurrency", default="50%")
    s = sub.add_parser("footage")
    s.add_argument("--job", required=True)
    s.add_argument("--dir", help="folder footage (default input/footage)")
    s = sub.add_parser("still")
    s.add_argument("--job", required=True)
    s.add_argument("--t", type=float, required=True)
    s.add_argument("--safe", action="store_true", help="tampilkan zona UI TikTok (merah)")
    a = p.parse_args()
    {"setup": cmd_setup, "prepare": cmd_prepare, "footage": cmd_footage, "check": cmd_check, "still": cmd_still, "render": cmd_render, "preview": cmd_preview}[a.cmd](a)


if __name__ == "__main__":
    main()
