"""Persiapan audio dengan ffmpeg (video badan dibuat di matte.py)."""
from __future__ import annotations

import json
import subprocess
from pathlib import Path


def probe(path: Path) -> dict:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
         "stream=width,height:format=duration", "-of", "json", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout
    d = json.loads(out)
    s = d["streams"][0]
    return {"width": int(s["width"]), "height": int(s["height"]), "duration": float(d["format"]["duration"])}


def _run(cmd: list[str]) -> bool:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stderr[-1500:])
    return r.returncode == 0


def prepare_audio(video: Path, job_dir: Path) -> dict:
    job_dir.mkdir(parents=True, exist_ok=True)
    info = probe(video)
    voice, a16 = job_dir / "voice.wav", job_dir / "audio16k.wav"
    if voice.exists() and a16.exists() and voice.stat().st_mtime > video.stat().st_mtime:
        print("  audio sudah ada, dilewati")
        return info
    base = ["ffmpeg", "-y", "-v", "error"]
    # suara: buang dengung rendah, kurangi noise ringan, samakan loudness (-16 LUFS)
    af = "highpass=f=80,afftdn=nf=-28,loudnorm=I=-16:TP=-1.5:LRA=11"
    if not _run(base + ["-i", str(video), "-vn", "-af", af, "-ar", "48000", "-ac", "2", str(voice)]):
        raise SystemExit("Gagal mengekstrak audio.")
    _run(base + ["-i", str(video), "-vn", "-ar", "16000", "-ac", "1", str(a16)])
    return info
