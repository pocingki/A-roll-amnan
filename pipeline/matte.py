"""Potong badan dari latar (AI Robust Video Matting, ONNX) -> video transparan fg.webm (VP9 + alpha).

Juga mengukur posisi kepala (rata-rata beberapa frame) supaya Remotion bisa
menaruh badan di bawah layar dengan ukuran wajah yang pas.
"""
from __future__ import annotations

import json
import subprocess
import time
import urllib.request
from pathlib import Path

import numpy as np

MODEL_URL = "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_mobilenetv3_fp32.onnx"
FG_HEIGHT = 1440  # resolusi video badan (cukup tajam untuk layar 1080 lebar)
MODEL_SIDE = 768  # AI bekerja di resolusi ini, lalu alpha diperbesar (4x lebih cepat)
FPS = 30


def model_path(root: Path) -> Path:
    p = root / "models" / "rvm_mobilenetv3_fp32.onnx"
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        print("  mengunduh model pemotong badan (15 MB, sekali saja)...")
        urllib.request.urlretrieve(MODEL_URL, p)
    return p


def _session(path: Path):
    import onnxruntime as ort

    providers = [p for p in ("CUDAExecutionProvider", "CPUExecutionProvider") if p in ort.get_available_providers()]
    return ort.InferenceSession(str(path), providers=providers), providers[0]


def _measure(alpha: np.ndarray) -> dict | None:
    """Ukur kepala dari satu alpha matte (nilai 0..1). Hasil dinormalisasi 0..1."""
    h, w = alpha.shape
    m = alpha > (127 if alpha.dtype == np.uint8 else 0.5)
    rows = m.sum(axis=1)
    on = np.where(rows > w * 0.02)[0]
    if len(on) == 0:
        return None
    top = int(on[0])
    band = m[top: top + int(h * 0.18)]  # area kepala (sebelum bahu)
    widths = band.sum(axis=1)
    xs = np.where(band.any(axis=0))[0]
    cx = float(np.mean(np.where(band)[1])) if band.any() else w / 2
    bottom = m[-max(2, h // 100):]
    return {
        "headTop": top / h,
        "faceCx": cx / w,
        "headW": float(np.percentile(widths, 90)) / w if len(widths) else 0.3,
        "touchesSides": bool(bottom[:, :3].any() and bottom[:, -3:].any()),
        "reachesBottom": bool(bottom.any()),
        "_xs": (int(xs.min()), int(xs.max())) if len(xs) else (0, w),
    }


def run(root: Path, video: Path, job_dir: Path, duration: float) -> dict:
    out = job_dir / "fg.webm"
    metrics_file = job_dir / "person.json"
    if out.exists() and metrics_file.exists() and out.stat().st_mtime > video.stat().st_mtime:
        print("  badan transparan sudah ada, dilewati")
        return json.loads(metrics_file.read_text(encoding="utf-8"))

    probe = json.loads(subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "json", str(video)],
        capture_output=True, text=True, check=True).stdout)["streams"][0]
    sw, sh = int(probe["width"]), int(probe["height"])
    H = FG_HEIGHT if sh >= FG_HEIGHT else sh // 2 * 2
    W = int(round(sw * H / sh / 2)) * 2

    sess, provider = _session(model_path(root))
    print(f"  memotong badan dari latar ({provider.replace('ExecutionProvider', '')}, {W}x{H})...")
    dec = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-hwaccel", "auto", "-i", str(video), "-vf", f"fps={FPS},scale={W}:{H}:flags=bicubic",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE,
    )
    enc = subprocess.Popen(
        ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "30", "-deadline", "realtime",
         "-cpu-used", "8", "-row-mt", "1", "-tile-columns", "3", "-threads", "16", "-g", str(FPS), "-auto-alt-ref", "0", str(out)],
        stdin=subprocess.PIPE,
    )
    import cv2

    k = min(1.0, MODEL_SIDE / max(W, H))
    mw, mh = int(W * k) // 2 * 2, int(H * k) // 2 * 2
    ds = np.array([min(1.0, 384 / max(mw, mh))], np.float32)
    rec = [np.zeros([1, 1, 1, 1], np.float32)] * 4
    frame_bytes = W * H * 3
    samples: list[dict] = []
    total = int(duration * FPS)
    n, t0 = 0, time.time()
    assert dec.stdout and enc.stdin
    while True:
        buf = dec.stdout.read(frame_bytes)
        if len(buf) < frame_bytes:
            break
        rgb = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
        small = cv2.resize(rgb, (mw, mh), interpolation=cv2.INTER_AREA) if k < 1 else rgb
        src = (small.astype(np.float32) * (1 / 255)).transpose(2, 0, 1)[None]
        _, pha, *rec = sess.run(None, {"src": src, "r1i": rec[0], "r2i": rec[1], "r3i": rec[2], "r4i": rec[3], "downsample_ratio": ds})
        a8 = (pha[0, 0] * 255).astype(np.uint8)
        if k < 1:
            a8 = cv2.resize(a8, (W, H), interpolation=cv2.INTER_LINEAR)
        rgba = np.empty((H, W, 4), np.uint8)
        rgba[..., :3] = rgb
        rgba[..., 3] = a8
        enc.stdin.write(rgba.tobytes())
        alpha = a8
        if n % 15 == 0:
            m = _measure(alpha)
            if m:
                samples.append(m)
        n += 1
        if n % 300 == 0:
            el = time.time() - t0
            print(f"    {n}/{total} frame ({n / el:.1f} fps, sisa ±{(total - n) / max(1e-6, n / el):.0f} dtk)")
    enc.stdin.close()
    enc.wait()
    dec.wait()
    if enc.returncode != 0 or not samples:
        raise SystemExit("Gagal membuat video badan transparan.")

    med = lambda k: float(np.median([s[k] for s in samples]))  # noqa: E731
    person = {
        "src": f"work/{job_dir.name}/fg.webm",
        "width": W,
        "height": H,
        "headTop": round(med("headTop"), 4),
        "faceCx": round(med("faceCx"), 4),
        "headW": round(med("headW"), 4),
        "touchesSides": sum(s["touchesSides"] for s in samples) > len(samples) / 2,
        "reachesBottom": sum(s["reachesBottom"] for s in samples) > len(samples) / 2,
    }
    metrics_file.write_text(json.dumps(person, indent=1), encoding="utf-8")
    print(f"  selesai {n} frame dalam {time.time() - t0:.0f} dtk")
    return person


def cutout(root: Path, src: Path, dest: Path, crop: list[float] | None = None) -> tuple[int, int]:
    """Hapus latar foto tokoh -> PNG transparan, dipangkas ke badan. `crop` = [x,y,w,h] pecahan
    (opsional, pilih satu orang dari foto ramai). Hasil di-cache. Return (lebar, tinggi)."""
    import cv2

    if dest.exists() and dest.stat().st_mtime > src.stat().st_mtime:
        im = cv2.imread(str(dest), cv2.IMREAD_UNCHANGED)
        return im.shape[1], im.shape[0]
    data = np.fromfile(str(src), np.uint8)  # aman untuk path berspasi/unicode di Windows
    bgr = cv2.imdecode(data, cv2.IMREAD_COLOR)
    if bgr is None:
        raise SystemExit(f"foto tidak bisa dibaca: {src}")
    if crop:
        h0, w0 = bgr.shape[:2]
        x, y, w, h = crop
        bgr = bgr[int(y * h0):int((y + h) * h0), int(x * w0):int((x + w) * w0)]
    H, W = bgr.shape[:2]
    k = min(1.0, 1600 / max(W, H))
    if k < 1:
        bgr = cv2.resize(bgr, (int(W * k) // 2 * 2, int(H * k) // 2 * 2), interpolation=cv2.INTER_AREA)
    H, W = bgr.shape[:2]
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    sess, _ = _session(model_path(root))
    src_t = (rgb.astype(np.float32) / 255).transpose(2, 0, 1)[None]
    ds = np.array([min(1.0, 512 / max(W, H))], np.float32)
    rec = [np.zeros([1, 1, 1, 1], np.float32)] * 4
    for _ in range(8):  # model video: ulangi frame yang sama supaya matte stabil
        _, pha, *rec = sess.run(None, {"src": src_t, "r1i": rec[0], "r2i": rec[1], "r3i": rec[2], "r4i": rec[3], "downsample_ratio": ds})
    a8 = (np.clip(pha[0, 0], 0, 1) * 255).astype(np.uint8)
    ys, xs = np.where(a8 > 40)
    if len(xs) < 100:
        raise SystemExit(f"tidak ada orang terdeteksi di {src.name} — pakai foto lain atau atur 'crop'")
    pad = int(0.03 * max(W, H))
    x0, x1 = max(0, xs.min() - pad), min(W, xs.max() + pad)
    y0, y1 = max(0, ys.min() - pad), min(H, ys.max() + 1)
    out = np.dstack([bgr, a8])[y0:y1, x0:x1]
    dest.parent.mkdir(parents=True, exist_ok=True)
    ok, buf = cv2.imencode(".png", out)
    buf.tofile(str(dest))
    return out.shape[1], out.shape[0]
