"""Persiapan audio dengan ffmpeg (video badan dibuat di matte.py)."""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

AUDIO_EXT = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"}


def probe(path: Path) -> dict:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_type,width,height:format=duration", "-of", "json", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout
    d = json.loads(out)
    dur = float(d["format"]["duration"])
    # file suara saja (VO) atau mp3 dengan gambar sampul: tidak ada video "asli"
    v = next((s for s in d.get("streams", []) if s.get("codec_type") == "video" and s.get("width")), None)
    if v is None or path.suffix.lower() in AUDIO_EXT:
        return {"width": 0, "height": 0, "duration": dur, "audioOnly": True}
    return {"width": int(v["width"]), "height": int(v["height"]), "duration": dur}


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


def detect_cuts(video: Path, threshold: float = 0.1, min_gap: float = 1.0) -> list[float]:
    """Detik sambungan klip (jump cut / ganti take) di video mentah, lewat skor perubahan adegan ffmpeg."""
    import re

    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(video), "-vf",
                        f"scale=270:480,select='gt(scene,{threshold})',showinfo", "-an", "-f", "null", "-"],
                       capture_output=True, text=True)
    cuts: list[float] = []
    for m in re.finditer(r"pts_time:([0-9.]+)", r.stderr):
        t = round(float(m.group(1)), 2)
        if t > 0.3 and (not cuts or t - cuts[-1] >= min_gap):
            cuts.append(t)
    return cuts


def lead_silence(video: Path, noise_db: int = -35, min_sil: float = 0.25) -> float:
    """Detik diam di awal video (sebelum suara pertama), lewat silencedetect ffmpeg."""
    import re

    r = subprocess.run(["ffmpeg", "-hide_banner", "-t", "30", "-i", str(video), "-vn", "-af",
                        f"silencedetect=noise={noise_db}dB:d={min_sil}", "-f", "null", "-"],
                       capture_output=True, text=True)
    st = re.search(r"silence_start: (-?[0-9.]+)", r.stderr)
    en = re.search(r"silence_end: ([0-9.]+)", r.stderr)
    if st and en and float(st.group(1)) <= 0.05:
        return float(en.group(1))
    return 0.0


def trim_start(video: Path, job_dir: Path, sec: float) -> Path:
    """Salinan video tanpa `sec` detik pertama (file asli user tidak diubah)."""
    out = job_dir / "source_trim.mp4"
    if out.exists() and out.stat().st_mtime > video.stat().st_mtime and (job_dir / "trim.txt").exists() \
            and (job_dir / "trim.txt").read_text().strip() == f"{sec:.3f}":
        return out
    ok = _run(["ffmpeg", "-y", "-v", "error", "-ss", f"{sec:.3f}", "-i", str(video), "-c:v", "libx264", "-crf", "16",
               "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", str(out)])
    if not ok:
        raise SystemExit("Gagal memotong jeda awal video.")
    (job_dir / "trim.txt").write_text(f"{sec:.3f}")
    return out
