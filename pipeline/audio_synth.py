"""Pembuat sound effect & musik latar sintetis (bebas hak cipta, 100% dibuat dari kode).

Hanya butuh numpy. Hasil: public/sfx/*.wav dan public/music/synth_<mood>.wav
"""
from __future__ import annotations

import wave
from pathlib import Path

import numpy as np

SR = 48000
RNG = np.random.default_rng(7)


# ---------------------------------------------------------------- utilitas
def _t(dur: float) -> np.ndarray:
    return np.arange(int(SR * dur)) / SR


def _norm(x: np.ndarray, peak: float = 0.9) -> np.ndarray:
    m = np.max(np.abs(x)) or 1.0
    return x / m * peak


def _lowpass(x: np.ndarray, cutoff: np.ndarray | float) -> np.ndarray:
    """One-pole lowpass dengan cutoff yang bisa berubah per sampel."""
    cutoff = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = 1.0 - np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def _highpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    return x - _lowpass(x, cutoff)


def _fft_convolve(x: np.ndarray, h: np.ndarray) -> np.ndarray:
    n = len(x) + len(h) - 1
    size = 1 << (n - 1).bit_length()
    y = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(h, size), size)[:n]
    return y


def _reverb(x: np.ndarray, seconds: float = 1.6, mix: float = 0.25) -> np.ndarray:
    tail = _t(seconds)
    ir = RNG.standard_normal(len(tail)) * np.exp(-tail * 4.5)
    ir = _lowpass(ir, 5000.0)
    wet = _fft_convolve(x, ir)[: len(x)]
    wet = wet / (np.max(np.abs(wet)) or 1) * np.max(np.abs(x))
    return x * (1 - mix) + wet * mix


def _stereo(left: np.ndarray, right: np.ndarray | None = None) -> np.ndarray:
    right = left if right is None else right
    return np.stack([left, right], axis=1)


def _write(path: Path, data: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if data.ndim == 1:
        data = _stereo(data)
    pcm = (np.clip(data, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


# ---------------------------------------------------------------- SFX
def sfx_whoosh(dur: float = 0.55, reverse: bool = False) -> np.ndarray:
    t = _t(dur)
    env = np.sin(np.pi * (t / dur)) ** 2
    env = env * np.exp(-((t / dur - 0.45) ** 2) * 3)
    sweep = 400 + 5200 * np.sin(np.pi * t / dur) ** 1.5
    noise = RNG.standard_normal(len(t))
    body = _highpass(_lowpass(noise, sweep), 150.0) * env
    pan = np.linspace(-0.8, 0.8, len(t))
    left, right = body * (1 - pan) / 2, body * (1 + pan) / 2
    out = _stereo(left, right)
    if reverse:
        out = out[::-1]
    return _norm(out, 0.8)


def sfx_pop() -> np.ndarray:
    t = _t(0.16)
    freq = 950 * np.exp(-t * 22) + 260
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = np.sin(phase) * np.exp(-t * 32)
    click = RNG.standard_normal(len(t)) * np.exp(-t * 900) * 0.3
    return _norm(tone + click, 0.85)


def sfx_ding() -> np.ndarray:
    t = _t(1.4)
    f0 = 1318.5
    partials = [(1, 1.0, 3.2), (2.76, 0.45, 5.0), (5.4, 0.22, 8.0), (2.0, 0.25, 4.0)]
    x = sum(a * np.sin(2 * np.pi * f0 * r * t) * np.exp(-t * d) for r, a, d in partials)
    x *= np.minimum(1, t * 400)
    return _norm(_reverb(x, 1.0, 0.2), 0.7)


def sfx_riser(dur: float = 1.4) -> np.ndarray:
    t = _t(dur)
    env = (t / dur) ** 2.2
    freq = 180 * (7 ** (t / dur))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone = (np.sin(phase) + 0.4 * np.sin(2 * phase)) * 0.5
    noise = _highpass(RNG.standard_normal(len(t)), 2500.0) * 0.6
    x = (tone + noise) * env
    x[-int(SR * 0.01):] *= np.linspace(1, 0, int(SR * 0.01))
    return _norm(x, 0.7)


def sfx_impact() -> np.ndarray:
    t = _t(1.1)
    freq = 95 * np.exp(-t * 6) + 38
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-t * 3.2)
    crack = _lowpass(RNG.standard_normal(len(t)), 2200.0) * np.exp(-t * 28) * 1.4
    return _norm(_reverb(sub + crack, 1.2, 0.18), 0.9)


def sfx_tick() -> np.ndarray:
    t = _t(0.035)
    x = _highpass(RNG.standard_normal(len(t)), 3000.0) * np.exp(-t * 260)
    x += np.sin(2 * np.pi * 2400 * t) * np.exp(-t * 300) * 0.5
    return _norm(x, 0.6)


def sfx_glitch() -> np.ndarray:
    t = _t(0.28)
    sq = np.sign(np.sin(2 * np.pi * 180 * t)) * (RNG.random(len(t)) > 0.5)
    gate = (np.floor(t * 40) % 2).astype(float)
    x = _lowpass(sq * gate, 3500.0) * np.exp(-t * 6)
    return _norm(x, 0.55)


def sfx_bass_drop() -> np.ndarray:
    t = _t(0.9)
    freq = 160 * np.exp(-t * 4) + 40
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return _norm(np.sin(phase) * np.exp(-t * 2.8), 0.9)


SFX = {
    "whoosh": lambda: sfx_whoosh(),
    "whoosh_out": lambda: sfx_whoosh(0.45, reverse=True),
    "pop": sfx_pop,
    "ding": sfx_ding,
    "riser": sfx_riser,
    "impact": sfx_impact,
    "tick": sfx_tick,
    "glitch": sfx_glitch,
    "bass_drop": sfx_bass_drop,
}


# ---------------------------------------------------------------- musik
NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}


def _hz(name: str, octave: int) -> float:
    return 440.0 * 2 ** ((NOTE[name] + 12 * (octave + 1) - 69) / 12)


def _chord(root: str, quality: str, octave: int = 3) -> list[float]:
    steps = {"min": [0, 3, 7, 10], "maj": [0, 4, 7, 11], "sus": [0, 5, 7, 10], "min9": [0, 3, 7, 14]}[quality]
    base = NOTE[root] + 12 * (octave + 1)
    return [440.0 * 2 ** ((base + s - 69) / 12) for s in steps]


def _pad(freqs: list[float], dur: float) -> np.ndarray:
    t = _t(dur)
    x = np.zeros(len(t))
    for f in freqs:
        for det in (-0.12, 0.0, 0.12):
            ff = f * 2 ** (det / 12)
            for h, a in ((1, 1.0), (2, 0.3), (3, 0.12)):
                x += a * np.sin(2 * np.pi * ff * h * t + RNG.random() * 6.28)
    att = np.minimum(1, t / 0.6)
    rel = np.minimum(1, (dur - t) / 0.6)
    return x * att * rel / (len(freqs) * 3)


def _pluck(f: float, dur: float) -> np.ndarray:
    t = _t(dur)
    x = sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (6 + 3 * h)) for h, a in ((1, 1), (2, 0.5), (3, 0.25), (4, 0.12)))
    return x * np.minimum(1, t * 800)


def _kick() -> np.ndarray:
    t = _t(0.35)
    freq = 120 * np.exp(-t * 30) + 45
    return np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 9)


def _hat(open_: bool = False) -> np.ndarray:
    t = _t(0.25 if open_ else 0.06)
    return _highpass(RNG.standard_normal(len(t)), 7000.0) * np.exp(-t * (18 if open_ else 70))


def _place(buf: np.ndarray, clip: np.ndarray, at: float, gain: float = 1.0) -> None:
    i = int(at * SR)
    j = min(len(buf), i + len(clip))
    if i < len(buf):
        buf[i:j] += clip[: j - i] * gain


MOODS = {
    # mood: (bpm, progression, drums, arpeggio)
    "serius": (84, [("D", "min9"), ("A#", "maj"), ("F", "maj"), ("C", "sus")], "soft", True),
    "semangat": (112, [("A", "min"), ("F", "maj"), ("C", "maj"), ("G", "sus")], "full", True),
    "santai": (90, [("F", "maj"), ("A", "min"), ("D", "min9"), ("C", "maj")], "light", False),
}


def make_music(mood: str, bars_per_chord: int = 2, loops: int = 2) -> np.ndarray:
    bpm, prog, drums, arp = MOODS[mood]
    beat = 60.0 / bpm
    bar = beat * 4
    total = bar * bars_per_chord * len(prog) * loops
    buf = np.zeros(int(total * SR) + SR)
    t0 = 0.0
    for _ in range(loops):
        for root, q in prog:
            seg = bar * bars_per_chord
            freqs = _chord(root, q, 3)
            _place(buf, _pad(freqs, seg + 0.4), t0, 0.55)
            # bas
            _place(buf, _pluck(freqs[0] / 2, seg) * 0.9, t0, 0.6)
            if arp:
                for k in range(int(seg / (beat / 2))):
                    f = freqs[[0, 2, 1, 3][k % 4]] * 2
                    _place(buf, _pluck(f, beat), t0 + k * beat / 2, 0.16)
            for b in range(int(seg / beat)):
                at = t0 + b * beat
                if drums == "full":
                    _place(buf, _kick(), at, 0.8)
                    _place(buf, _hat(), at + beat / 2, 0.22)
                    if b % 2 == 1:
                        _place(buf, _hat(True), at, 0.12)
                elif drums == "soft":
                    if b % 2 == 0:
                        _place(buf, _kick(), at, 0.55)
                    _place(buf, _hat(), at + beat / 2, 0.08)
                else:
                    _place(buf, _hat(), at + beat / 2, 0.1)
            t0 += seg
    buf = buf[: int(total * SR)]
    buf = _reverb(buf, 2.0, 0.22)
    # crossfade ujung supaya loop mulus
    fade = int(SR * 0.05)
    buf[:fade] *= np.linspace(0, 1, fade)
    buf[-fade:] *= np.linspace(1, 0, fade)
    left = buf
    right = np.roll(buf, int(SR * 0.012))  # sedikit lebar stereo
    return _norm(_stereo(left, right), 0.8)


def build_all(public: Path, force: bool = False) -> None:
    for name, fn in SFX.items():
        p = public / "sfx" / f"{name}.wav"
        if force or not p.exists():
            _write(p, fn())
            print(f"  sfx   {p.name}")
    import subprocess

    for mood in MOODS:
        mp3 = public / "music" / f"synth_{mood}.mp3"
        if force or not mp3.exists():
            wav = mp3.with_suffix(".wav")
            _write(wav, make_music(mood))
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-b:a", "192k", str(mp3)], check=True)
            wav.unlink()
            print(f"  musik {mp3.name}")
