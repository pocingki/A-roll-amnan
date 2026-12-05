"""Timing kata: Whisper mendengar audio, lalu teks dari script.txt dicocokkan
ke waktu hasil Whisper. Subtitle memakai ejaan script (bukan tebakan Whisper)."""
from __future__ import annotations

import difflib
import json
import re
from pathlib import Path

SENT_END = re.compile(r"[.!?…]+[\"')\]]*$")


def _norm(w: str) -> str:
    return re.sub(r"[^\w]", "", w.lower())


def read_script(path: Path) -> list[str]:
    lines = []
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue  # baris komentar/judul diabaikan
        line = re.sub(r"\[[^\]]*\]", "", line)  # catatan [dalam kurung siku] diabaikan
        if line and not SENT_END.search(line):
            line += "."  # tiap baris dianggap akhir kalimat
        lines.append(line)
    return re.findall(r"\S+", " ".join(lines))


def transcribe(audio: Path, model_name: str, prompt: str | None) -> list[dict]:
    import torch
    import whisper

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"  Whisper '{model_name}' di {device.upper()}...")
    model = whisper.load_model(model_name, device=device)
    res = model.transcribe(
        str(audio), language="id", word_timestamps=True,
        initial_prompt=prompt, fp16=(device == "cuda"), condition_on_previous_text=False,
    )
    words = []
    for seg in res["segments"]:
        for w in seg.get("words", []):
            txt = w["word"].strip()
            if txt:
                words.append({"w": txt, "s": float(w["start"]), "e": float(w["end"])})
    return words


def align(script_words: list[str], heard: list[dict], duration: float) -> tuple[list[dict], float]:
    a = [_norm(w) for w in script_words]
    b = [_norm(w["w"]) for w in heard]
    times: list[tuple[float, float] | None] = [None] * len(a)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    matched = 0
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "equal" or (op == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1):
                times[i1 + k] = (heard[j1 + k]["s"], heard[j1 + k]["e"])
            matched += (i2 - i1) if op == "equal" else 0
        elif op == "replace":
            # beda jumlah kata: bagi rentang waktu yang didengar secara proporsional
            s, e = heard[j1]["s"], heard[j2 - 1]["e"]
            _spread(times, script_words, i1, i2, s, e)
    # isi kata yang belum punya waktu dengan interpolasi di antara tetangganya
    i = 0
    while i < len(times):
        if times[i] is None:
            j = i
            while j < len(times) and times[j] is None:
                j += 1
            s = times[i - 1][1] if i > 0 else (heard[0]["s"] if heard else 0.0)
            e = times[j][0] if j < len(times) else (heard[-1]["e"] if heard else duration)
            _spread(times, script_words, i, j, s, max(e, s + 0.1 * (j - i)))
            i = j
        else:
            i += 1
    out = [{"w": w, "s": round(t[0], 3), "e": round(t[1], 3)} for w, t in zip(script_words, times)]  # type: ignore[index]
    return out, matched / max(1, len(a))


def _spread(times: list, words: list[str], i1: int, i2: int, s: float, e: float) -> None:
    lens = [max(1, len(w)) for w in words[i1:i2]]
    total = sum(lens)
    cur = s
    for k, L in enumerate(lens):
        d = (e - s) * L / total
        times[i1 + k] = (cur, cur + d * 0.92)
        cur += d


def sentences_from(words: list[dict]) -> list[dict]:
    out, cur = [], []
    for w in words:
        cur.append(w)
        if SENT_END.search(w["w"]):
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return [{"text": " ".join(x["w"] for x in s), "s": s[0]["s"], "e": s[-1]["e"]} for s in out]


def run(job_dir: Path, script: Path | None, model_name: str, duration: float) -> dict:
    script_words: list[str] = read_script(script) if script else []
    # Catatan: initial_prompt dari script sengaja TIDAK dipakai -- di model kecil
    # itu bisa membuat Whisper melompati bagian awal audio.
    heard = transcribe(job_dir / "audio16k.wav", model_name, None)
    if script_words and len(heard) < 0.7 * len(script_words) and model_name != "medium":
        print(f"  Whisper hanya menangkap {len(heard)}/{len(script_words)} kata, ulang dengan model 'medium'...")
        heard = transcribe(job_dir / "audio16k.wav", "medium", None)
    (job_dir / "heard.json").write_text(json.dumps(heard, ensure_ascii=False, indent=1), encoding="utf-8")

    if script_words:
        words, ratio = align(script_words, heard, duration)
    else:
        words, ratio = heard, 1.0
    sentences = sentences_from(words)

    (job_dir / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=1), encoding="utf-8")
    (job_dir / "sentences.json").write_text(json.dumps(sentences, ensure_ascii=False, indent=1), encoding="utf-8")
    lines = [f"{i:02d} [{s['s']:6.2f} - {s['e']:6.2f}] {s['text']}" for i, s in enumerate(sentences)]
    (job_dir / "transcript.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return {"words": len(words), "sentences": len(sentences), "match": round(ratio, 3), "has_script": bool(script_words)}
