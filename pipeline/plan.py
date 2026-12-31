"""Validasi plan.json + menyusun props.json untuk Remotion (termasuk jadwal SFX otomatis)."""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

FPS = 30
MOTION_BG = {"spotlight", "neon", "particles", "paper"}
# gaya per brand: "pas" = PAS Newsroom (merah + logo), "pribadi" = akun pribadi (merah, tanpa logo)
BRANDS = {
    "pribadi": {"palette": "pas", "logo": None},
    "pas": {"palette": "pas", "logo": {"file": "input/footage/PAS NEWSROOM WHITE LOGO.png", "height": 125}},
}
CUTAWAY_KINDS = {"footage", "kinetic", "object", "quote", "logos", "anim"}
TRANSITIONS = {"cut", "flash", "zoom", "whip", "glitch", "bar"}
LINE_STYLES = {"big", "small", "script", "block", "highlight"}
# Batas huruf per baris supaya teks tetap besar & di dalam bingkai/area aman (lihat TEXT_W di Cutaway.tsx)
LINE_MAX_CHARS = {"block": 9, "big": 14, "script": 16, "small": 24, "highlight": 14}
BROLL_TYPES = {"stat", "checklist", "locations", "timeline", "warning", "compare", "statement", "icons", "phone", "photo", "anim"}
ANIM_SCENES = {"house-fire-rebuild", "school-repair", "budget-stamp", "calendar", "truck-delivery", "factory", "house-wait", "evidence-swap", "police-lineup", "evidence-missing", "court-gavel", "hold-promise", "wealth-vs-salary", "door-missing", "number-drop", "kitchen-prep", "harbor-build", "tv-news", "family-table", "deal-handshake", "lng-plant", "worker-crowd", "long-road", "local-economy", "thanks-workers", "leaked-list", "midnight-meeting", "data-edit", "staff-order", "knock-ignored", "world-react", "loud-soft", "mosque-gather", "mosque-coop", "mosque-kiosk"}
ANIM_BEATS = {"house-fire-rebuild": 2, "school-repair": 2, "budget-stamp": 2, "calendar": 1, "truck-delivery": 1, "factory": 2, "house-wait": 0, "evidence-swap": 2, "police-lineup": 2, "evidence-missing": 2, "court-gavel": 1, "hold-promise": 2, "wealth-vs-salary": 2, "door-missing": 2, "number-drop": 2, "kitchen-prep": 2, "harbor-build": 2, "tv-news": 2, "family-table": 2, "deal-handshake": 2, "lng-plant": 3, "worker-crowd": 1, "long-road": 1, "local-economy": 2, "thanks-workers": 4, "leaked-list": 3, "midnight-meeting": 3, "data-edit": 3, "staff-order": 2, "knock-ignored": 2, "world-react": 3, "loud-soft": 3, "mosque-gather": 2, "mosque-coop": 3, "mosque-kiosk": 3}
ANIM_SFX = {"house-fire-rebuild": [("impact", 0.3), ("pop", 0.3)], "school-repair": [("tick", 0.3), ("ding", 0.3)], "budget-stamp": [("pop", 0.25), ("impact", 0.45)], "calendar": [("tick", 0.3)], "truck-delivery": [("pop", 0.3)], "factory": [("pop", 0.25), ("pop", 0.25)], "house-wait": [], "evidence-swap": [("whoosh", 0.35), ("pop", 0.3)], "police-lineup": [("pop", 0.3), ("whoosh", 0.3)], "evidence-missing": [("pop", 0.25), ("tick", 0.3)], "court-gavel": [("impact", 0.5)], "hold-promise": [("pop", 0.3), ("impact", 0.4)], "wealth-vs-salary": [("pop", 0.3), ("riser", 0.3)], "door-missing": [("pop", 0.3), ("impact", 0.4)], "number-drop": [("pop", 0.3), ("impact", 0.4)], "kitchen-prep": [("whoosh", 0.3), ("pop", 0.3), ("ding", 0.3), ("ding", 0.3), ("ding", 0.3)], "harbor-build": [("impact", 0.45), ("whoosh", 0.35), ("pop", 0.3)], "tv-news": [("pop", 0.3), ("pop", 0.25)], "family-table": [("pop", 0.3), ("ding", 0.3)], "deal-handshake": [("riser", 0.25), ("impact", 0.4)], "lng-plant": [("riser", 0.25), ("whoosh", 0.35), ("ding", 0.3)], "worker-crowd": [("tick", 0.3)], "long-road": [("ding", 0.3), ("pop", 0.25), ("pop", 0.25)], "local-economy": [("pop", 0.3), ("ding", 0.3)], "thanks-workers": [("pop", 0.25), ("pop", 0.25), ("pop", 0.25), ("pop", 0.25)], "leaked-list": [("whoosh", 0.3), ("tick", 0.25), ("ding", 0.35)], "midnight-meeting": [("impact", 0.35), ("pop", 0.3), ("impact", 0.4)], "data-edit": [("pop", 0.3), ("ding", 0.3), ("ding", 0.35)], "staff-order": [("whoosh", 0.25), ("impact", 0.35)], "knock-ignored": [("pop", 0.35), ("pop", 0.35), ("pop", 0.35), ("impact", 0.35)], "world-react": [("pop", 0.3), ("impact", 0.35), ("pop", 0.25)], "loud-soft": [("impact", 0.4), ("whoosh", 0.35), ("pop", 0.25)], "mosque-gather": [("pop", 0.3), ("ding", 0.3)], "mosque-coop": [("pop", 0.3), ("whoosh", 0.35), ("ding", 0.3)], "mosque-kiosk": [("pop", 0.3), ("ding", 0.3), ("ding", 0.25)]}


class PlanError(Exception):
    pass


def lucide_icons(root: Path) -> set[str]:
    cache = root / "public" / "work" / "_icons.txt"
    if not cache.exists():
        r = subprocess.run(
            ["node", "-e", "console.log(Object.keys(require('lucide-react').icons).join('\\n'))"],
            capture_output=True, text=True, cwd=root,
        )
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_text(r.stdout, encoding="utf-8")
    return set(cache.read_text(encoding="utf-8").split())


def _item_delays(n: int, start: float, end: float, times: list[float] | None = None) -> list[float]:
    """Sama persis dengan itemDelays() di src/broll/bodies.tsx (hasil dalam detik absolut)."""
    out = []
    for i in range(n):
        if times and i < len(times):
            out.append(max(start, times[i]))
        else:
            frames = round(8 + (i * ((end - start) * FPS * 0.65)) / max(1, n))
            out.append(start + frames / FPS)
    return out


# Nama ikon lama/umum -> nama di lucide versi terpasang
ICON_ALIASES = {
    "Trash2": "Trash", "TriangleAlert": "TriangleExclamationPoint", "AlertTriangle": "TriangleExclamationPoint",
    "Warning": "TriangleExclamationPoint", "AlertCircle": "CircleAlert", "CloudAlert": "CloudFog",
    "Smoke": "CloudFog", "Money": "Banknote", "Users2": "Users", "CheckCircle": "CircleCheck",
    "XCircle": "CircleX", "Electricity": "Zap", "Lightning": "Zap", "Garbage": "Trash",
}


def resolve_icon(name: str, icons: set[str]) -> str:
    if name in icons:
        return name
    for cand in (ICON_ALIASES.get(name), name.rstrip("0123456789")):
        if cand and cand in icons:
            return cand
    low = name.lower()
    for i in sorted(icons, key=len):
        if i.lower().startswith(low) or low.startswith(i.lower()) and len(i) > 3:
            return i
    return "Sparkles"


def _chk_anim(a: dict, w: str, warn: list[str]) -> None:
    if a.get("scene") not in ANIM_SCENES:
        raise PlanError(f"{w}: scene '{a.get('scene')}' tidak dikenal. Pilihan: {sorted(ANIM_SCENES)}")
    need = ANIM_BEATS[a["scene"]]
    if len(a.get("beats", []) or []) < need:
        warn.append(f"{w}: scene '{a['scene']}' sebaiknya punya {need} beats (detik kata aksinya diucapkan) — sekarang pakai waktu bawaan")
    for k, t in enumerate(a.get("beats", []) or []):
        if not (a["start"] <= t < a["end"]):
            warn.append(f"{w}: beats[{k}] {t} di luar durasi")
    for t in a.get("tags", []) or []:
        if len(t.get("text", "")) > 16:
            warn.append(f"FRAME: {w}: tag '{t['text']}' > 16 huruf → bisa keluar frame; ringkas")


def _anim_sfx(a: dict, add) -> None:
    for (name, vol), t in zip(ANIM_SFX[a["scene"]], a.get("beats", []) or []):
        add(name, t, vol)
    for t in a.get("tags", []) or []:
        add("pop", t["at"], 0.3)


def validate(plan: dict, duration: float, icons: set[str]) -> list[str]:
    warn: list[str] = []

    def chk_time(o: dict, what: str) -> None:
        if not (0 <= o["start"] < o["end"]):
            raise PlanError(f"{what}: start/end tidak valid ({o['start']}–{o['end']})")
        if o["end"] > duration + 0.05:
            warn.append(f"{what}: end {o['end']} melewati durasi {duration:.2f}, dipotong")
            o["end"] = round(duration, 3)

    def chk_icon(obj: dict, what: str) -> None:
        name = obj.get("icon")
        if not name or not icons or name in icons:
            return
        fixed = resolve_icon(name, icons)
        warn.append(f"{what}: ikon '{name}' tidak ada di lucide → pakai '{fixed}'")
        obj["icon"] = fixed

    for i, st in enumerate(plan.get("stickers", []) or []):
        chk_time(st, f"sticker[{i}]")
        chk_icon(st, f"sticker[{i}]")
    for i, h in enumerate(plan.get("headlines", [])):
        chk_time(h, f"headline[{i}]")
        if not h.get("title"):
            raise PlanError(f"headline[{i}] wajib punya title")
        chk_icon(h, f"headline[{i}]")

    broll = sorted(plan.get("broll", []), key=lambda b: b["start"])
    for i, b in enumerate(broll):
        chk_time(b, f"broll[{i}]")
        if b.get("type") not in BROLL_TYPES:
            raise PlanError(f"broll[{i}]: type '{b.get('type')}' tidak dikenal. Pilihan: {sorted(BROLL_TYPES)}")
        if b["end"] - b["start"] < 1.2:
            warn.append(f"broll[{i}] ({b['type']}) kurang dari 1.2 detik, terlalu cepat dibaca")
        if i and b["start"] < broll[i - 1]["end"]:
            warn.append(f"broll[{i}] tumpang tindih dengan sebelumnya → awalnya digeser")
            b["start"] = broll[i - 1]["end"]
        chk_icon(b, f"broll[{i}]")
        if b["type"] == "anim":
            _chk_anim(b, f"broll[{i}] (anim)", warn)
        for it in b.get("items", []) if b["type"] == "icons" else []:
            chk_icon(it, f"broll[{i}].items")
    plan["broll"] = broll

    st = plan.get("stepTracker")
    if st:
        chk_time(st, "stepTracker")
        if len(st.get("marks", [])) != len(st.get("steps", [])):
            raise PlanError("stepTracker: jumlah marks harus sama dengan jumlah steps")
    if plan.get("cta"):
        chk_time(plan["cta"], "cta")
        chk_icon(plan["cta"], "cta")
    for i, z in enumerate(plan.get("zooms", []) or []):
        chk_time(z, f"zoom[{i}]")

    cws = sorted(plan.get("cutaways", []), key=lambda c: c["start"])
    for i, c in enumerate(cws):
        w = f"cutaway[{i}] ({c.get('kind')} {c['start']} dtk)"
        chk_time(c, w)
        if c.get("kind") not in CUTAWAY_KINDS:
            raise PlanError(f"{w}: kind harus salah satu {sorted(CUTAWAY_KINDS)}")
        for k in ("in", "out"):
            if c.get(k) and c[k] not in TRANSITIONS:
                raise PlanError(f"{w}: transisi '{c[k]}' tidak dikenal. Pilihan: {sorted(TRANSITIONS)}")
        if c["kind"] == "footage" and not c.get("file"):
            raise PlanError(f"{w}: footage butuh 'file'")
        for k, m in enumerate(c.get("marks", []) or []):
            r = m.get("box")
            if not (isinstance(r, list) and len(r) == 4 and all(0 <= v <= 1 for v in r)):
                raise PlanError(f"{w}: marks[{k}].box harus [x, y, lebar, tinggi] pecahan 0..1 dari gambar")
            if m.get("at") is not None and not (c["start"] <= m["at"] < c["end"]):
                warn.append(f"{w}: marks[{k}].at {m['at']} di luar durasi cutaway")
        if c["kind"] == "quote":
            if not c.get("file") or not c.get("quote"):
                raise PlanError(f"{w}: quote butuh 'file' (foto tokoh) dan 'quote' (isi omongan)")
            if len(c["quote"].replace("*", "")) > 110:
                warn.append(f"FRAME: {w}: kutipan {len(c['quote'])} huruf > 110 → huruf mengecil; ringkas kutipannya")
            if c["end"] - c["start"] < 2.0:
                warn.append(f"{w}: kutipan < 2 detik, susah terbaca")
        if c["kind"] == "logos":
            fs = c.get("files") or []
            if len(fs) < 2:
                raise PlanError(f"{w}: logos butuh 'files' (minimal 2 logo)")
            if c.get("times") and len(c["times"]) != len(fs):
                raise PlanError(f"{w}: jumlah 'times' harus sama dengan jumlah 'files'")
            if c.get("names") and len(c["names"]) != len(fs):
                raise PlanError(f"{w}: jumlah 'names' harus sama dengan jumlah 'files'")
            if (c["end"] - c["start"]) / len(fs) < 0.25:
                warn.append(f"{w}: {len(fs)} logo dalam {c['end'] - c['start']:.1f} dtk — terlalu cepat (< 0.25 dtk per logo)")
            for ln in c.get("lines", []) or []:
                if len(ln.get("text", "")) > 22:
                    warn.append(f"FRAME: {w}: baris '{ln['text']}' terlalu panjang untuk logos (maks 22 huruf)")
        if c["kind"] == "anim":
            _chk_anim(c, w, warn)
        if c["kind"] == "kinetic" and not c.get("lines"):
            raise PlanError(f"{w}: kinetic butuh 'lines'")
        if c.get("lines"):
            for ln in c["lines"]:
                if ln.get("style", "big") not in LINE_STYLES:
                    raise PlanError(f"{w}: style '{ln.get('style')}' tidak dikenal. Pilihan: {sorted(LINE_STYLES)}")
                lim = LINE_MAX_CHARS[ln.get("style", "big")]
                if len(ln.get("text", "")) > lim:
                    warn.append(f"FRAME: {w}: baris '{ln['text']}' ({len(ln['text'])} huruf) > {lim} untuk style "
                                f"'{ln.get('style', 'big')}' → huruf mengecil/mepet frame; pecah jadi 2 baris")
            if len(c["lines"]) > 5:
                warn.append(f"{w}: lebih dari 5 baris, terlalu padat")
        if c["kind"] == "object":
            c.setdefault("icon", "Sparkles")
            chk_icon(c, w)
        if c["end"] - c["start"] < 0.8:
            warn.append(f"{w}: kurang dari 0.8 detik, terlalu cepat")
        if c.get("focus") is not None and not (isinstance(c["focus"], list) and len(c["focus"]) == 2):
            raise PlanError(f"{w}: focus harus [x, y] dengan nilai 0..1")
        if i and c["start"] < cws[i - 1]["end"]:
            warn.append(f"{w}: tumpang tindih dengan cutaway sebelumnya → awalnya digeser")
            c["start"] = cws[i - 1]["end"]
        # grafik lain tertutup cutaway (layar penuh)
        for o in plan.get("broll", []) + plan.get("headlines", []):
            if o["start"] < c["end"] - 0.2 and o["end"] > c["start"] + 0.2:
                warn.append(f"{w}: menutupi grafik/headline di {o['start']} dtk — geser salah satunya")
    plan["cutaways"] = cws
    if duration and cws:
        share = sum(c["end"] - c["start"] for c in cws) / duration
        if share > 0.6:
            warn.append(f"cutaway {share:.0%} dari durasi — pembicara jarang tampil (ideal 20–45%)")
    return warn


def auto_zooms(sentences: list[dict], broll: list[dict], emphasis: list[dict]) -> list[dict]:
    """Punch-in bergantian tiap kalimat (1.0 ↔ 1.14), plus zoom tegas di momen penekanan."""
    zooms = [
        {"start": max(0.0, s["s"] - 0.05), "end": s["e"] + 0.05, "scale": 1.14}
        for i, s in enumerate(sentences)
        if i % 2 == 1
    ]
    # zoom tegas memotong zoom kalimat yang bertumpuk dengannya
    for e in emphasis:
        ez = {"start": e["start"], "end": e["end"], "scale": e.get("scale", 1.3)}
        if "from" in e:  # zoom pelan: mulai dari `from` lalu halus ke `scale` (mis. zoom out perlahan)
            ez["from"] = e["from"]
        cut: list[dict] = []
        for z in zooms:
            if z["end"] <= ez["start"] or z["start"] >= ez["end"]:
                cut.append(z)
                continue
            if z["start"] < ez["start"]:
                cut.append({**z, "end": ez["start"]})
            if z["end"] > ez["end"]:
                cut.append({**z, "start": ez["end"]})
        zooms = cut + [ez]
    zooms.sort(key=lambda z: z["start"])
    return [z for z in zooms if z["end"] - z["start"] > 0.2]


def _visual_events(plan: dict) -> list[tuple[float, str]]:
    """Semua momen layar berubah (untuk cek hook & ritme)."""
    ev: list[tuple[float, str]] = []
    for c in plan.get("cutaways", []):
        ev += [(c["start"], f"cutaway {c['kind']}"), (c["end"], "kembali ke pembicara")]
        for ln in c.get("lines", [])[1:]:
            if ln.get("at") is not None:
                ev.append((ln["at"], "baris kinetic"))
    for b in plan.get("broll", []):
        ev += [(b["start"], f"B-roll {b['type']}"), (b["end"], "B-roll selesai")]
        ev += [(t, "item muncul") for t in b.get("times", []) or []]
    for x in plan.get("broll", []) + plan.get("cutaways", []):
        if x.get("type") == "anim" or x.get("kind") == "anim":
            ev += [(t, "aksi animasi") for t in x.get("beats", []) or []]
            ev += [(t["at"], "tag animasi") for t in x.get("tags", []) or []]
    for h in plan.get("headlines", []):
        ev.append((h["start"], "headline"))
    for z in plan.get("emphasis", []):
        ev.append((z["start"], "zoom tegas"))
    for bg in plan.get("backgrounds", []):
        ev.append((bg["start"], "ganti latar"))
    if plan.get("cta"):
        ev.append((plan["cta"]["start"], "CTA"))
    return sorted(ev)


HOOK_FACE_SEC = 3.0  # 0–3 dtk: wajah pembicara, tanpa intro/logo/layar gelap/grafik
HOOK_MAX_WORDS = 8
HOOK_ZOOM = {"start": 0.0, "end": 1.5, "from": 1.10, "scale": 1.0}  # punch-in 110% di frame 0 → 100% di 1,5 dtk


def hook_words(text: str) -> list[str]:
    return [w for w in re.sub(r"[*_]", " ", text).split() if w.strip(",.!?:;\"'")]


def hook_rules(plan: dict, has_face: bool) -> None:
    """Aturan wajib 3 detik pertama (talking head). Pelanggaran = PlanError."""
    if not has_face:
        return
    h = plan.get("hook")
    if not h or not str(h.get("text", "")).strip():
        raise PlanError('HOOK: wajib ada "hook": {"text": "..."} — teks hook besar (maks 8 kata) dari frame 0 sampai detik 3')
    n = len(hook_words(h["text"]))
    if n > HOOK_MAX_WORDS:
        raise PlanError(f"HOOK: teks hook {n} kata — maksimal {HOOK_MAX_WORDS} kata: '{h['text']}'")
    bad = []
    for kind, items in (("cutaway", plan.get("cutaways", [])), ("B-roll", plan.get("broll", [])),
                        ("headline", plan.get("headlines", [])), ("pill", plan.get("pills", []) or [])):
        for x in items:
            if x["start"] < HOOK_FACE_SEC:
                bad.append(f"{kind} {x['start']:.2f}")
    st = plan.get("stepTracker")
    if st and st["start"] < HOOK_FACE_SEC:
        bad.append(f"stepTracker {st['start']:.2f}")
    if bad:
        raise PlanError(f"HOOK: 0–{HOOK_FACE_SEC:g} dtk harus wajah kamu (tanpa intro/logo/grafik) — geser ke >= {HOOK_FACE_SEC:g} dtk: " + ", ".join(bad))


def hook_zoom(zooms: list[dict]) -> list[dict]:
    """Punch-in hook (110% → 100% di 0–1,5 dtk), lalu tetap 100% sampai detik 3; zoom lain mulai setelahnya."""
    z0 = dict(HOOK_ZOOM)
    out = [z0]
    for z in zooms:
        if z["end"] <= HOOK_FACE_SEC:
            continue
        out.append({**z, "start": max(z["start"], HOOK_FACE_SEC)})
    return [z for z in out if z["end"] - z["start"] > 0.2]


def hook_check(plan: dict, words: list[dict], duration: float, has_face: bool = True) -> list[str]:
    """Aturan hook & retensi (lihat reference.md → 'Hook & retensi')."""
    warn: list[str] = []
    ev = _visual_events(plan)
    t0 = [t for t, _ in ev if t > 0.01]
    if not has_face:  # mode VO: tetap buka dengan grafik/teks besar di detik 0
        first_visual = min([c["start"] for c in plan.get("cutaways", [])] + [h["start"] for h in plan.get("headlines", [])] + [99])
        if first_visual > 0.3:
            warn.append(f"HOOK: mode VO — buka dengan cutaway/headline di detik 0 (sekarang {'belum ada' if first_visual > 90 else f'{first_visual:.1f} dtk'})")
    if words and words[0]["s"] > 0.6:
        warn.append(f"HOOK: kata pertama baru terdengar di {words[0]['s']:.1f} dtk — ada jeda diam di awal (jalankan prepare lagi: jeda awal dipotong otomatis)")
    if words:
        opener = " ".join(w["w"].lower().strip(",.!?") for w in words[:3])
        if any(g in opener for g in ("halo", "hai", "assalamualaikum", "selamat pagi", "selamat datang", "oke guys", "di video ini")):
            warn.append(f"HOOK: dibuka dengan sapaan ('{opener}…') — sarankan user mulai langsung dari kalimat paling menarik")
    if plan.get("hook"):
        t0 = t0 + [float(plan["hook"].get("end", HOOK_FACE_SEC)), HOOK_ZOOM["end"]]
        t0.sort()
    # ritme: tidak boleh > 5 detik tanpa perubahan visual
    pts = [0.0] + [t for t in t0 if t < duration] + [duration]
    for a, b in zip(pts, pts[1:]):
        if b - a > 5.0:
            warn.append(f"RITME: {a:.1f}–{b:.1f} dtk ({b - a:.1f} dtk) tanpa perubahan visual — tambah emphasis/B-roll/cutaway")
    # re-hook di tengah: ada cutaway/headline di 40–60% durasi
    mid = [x for x in plan.get("cutaways", []) + plan.get("headlines", []) if 0.35 * duration <= x["start"] <= 0.65 * duration]
    if not mid:
        warn.append("RETENSI: belum ada re-hook (cutaway/headline) di tengah video (35–65% durasi)")
    return warn


def sfx_cues(plan: dict, has_number_riser: bool = True) -> list[dict]:
    cues: list[dict] = []

    def add(name: str, t: float, vol: float) -> None:
        cues.append({"src": f"sfx/{name}.wav", "start": round(max(0.0, t), 3), "volume": vol})

    for h in plan.get("headlines", []):
        if h.get("number") is not None:
            if has_number_riser:
                add("riser", h["start"] - 1.3, 0.22)
            add("impact", h["start"], 0.5)
        else:
            add("pop", h["start"], 0.45)
        if h.get("icon"):
            add("pop", h["start"] + 14 / FPS, 0.35)

    for b in plan.get("broll", []):
        s, e = b["start"], b["end"]
        add("whoosh", s - 0.12, 0.45)
        add("whoosh_out", e - 0.3, 0.22)
        t = b["type"]
        if t == "checklist":
            for at in _item_delays(len(b["items"]), s, e, b.get("times")):
                add("ding", at, 0.3)
        elif t in ("locations", "icons"):
            for at in _item_delays(len(b["items"]), s, e, b.get("times")):
                add("pop", at, 0.4)
        elif t == "stat":
            count_end = s + max(12, (e - s) * FPS * 0.55) / FPS
            k = s + 6 / FPS
            while k < count_end:
                add("tick", k, 0.12)
                k += 0.075
            add("ding", count_end, 0.32)
        elif t == "warning":
            add("glitch", s + 0.05, 0.3)
            add("bass_drop", s + 0.05, 0.4)
        elif t == "compare":
            add("impact", s + 8 / FPS, 0.35)
        elif t == "timeline":
            for i in range(len(b["stages"])):
                add("pop", s + (i * 5) / FPS + 0.1, 0.25)
        elif t == "anim":
            _anim_sfx(b, add)

    # hook: dentuman di frame pertama bila video dibuka dengan grafik
    if any(x["start"] < 0.3 for x in plan.get("cutaways", []) + plan.get("headlines", [])):
        add("impact", 0.0, 0.45)
    tr_sfx = {"flash": [("impact", 0.0, 0.32), ("whoosh", -0.1, 0.35)], "zoom": [("whoosh", -0.12, 0.45)],
              "whip": [("whoosh", -0.08, 0.5)], "glitch": [("glitch", 0.0, 0.35)], "bar": [("whoosh", -0.05, 0.45)], "cut": [("pop", 0.0, 0.3)]}
    for c in plan.get("cutaways", []):
        for name, dt, vol in tr_sfx[c.get("in", "flash")]:
            add(name, c["start"] + dt, vol)
        if c.get("out", "zoom") != "cut":
            add("whoosh_out", c["end"] - 0.25, 0.25)
        if c["kind"] == "kinetic":
            lines = c["lines"]
            for i, ln in enumerate(lines[1:], 1):
                at = ln.get("at", c["start"] + (4 + i * (c["end"] - c["start"]) * FPS * 0.6 / len(lines)) / FPS)
                add("bass_drop" if ln.get("style") == "block" else "pop", at, 0.3 if ln.get("style") == "block" else 0.25)
        for k, m in enumerate(c.get("marks", []) or []):
            add("pop", m.get("at", c["start"] + 0.6 + k * 0.35), 0.15)
        if c["kind"] == "quote":
            add("pop", c["start"] + 0.35, 0.25)
            if c.get("name"):
                add("pop", c["start"] + 0.75, 0.2)
        elif c["kind"] == "anim":
            _anim_sfx(c, add)
        elif c["kind"] == "logos":
            n = len(c["files"])
            ts = c.get("times") or [c["start"] + 0.3 + k * (c["end"] - c["start"] - 0.5) / n for k in range(n)]
            for k, t in enumerate(ts):
                add("pop", t, 0.22 if k else 0.3)
        elif c["kind"] == "object":
            add("riser", c["start"] - 0.9, 0.15)
            add("ding", c["start"] + 0.45, 0.3)

    for t in plan.get("_cutFx", []):  # transisi zoom-blur di sambungan klip
        add("whoosh", t - 0.12, 0.22)

    st = plan.get("stepTracker")
    if st:
        for m in st["marks"]:
            add("pop", m, 0.4)
    if plan.get("cta"):
        add("pop", plan["cta"]["start"], 0.45)
        add("ding", plan["cta"]["start"] + 0.25, 0.25)
    for z in plan.get("emphasis", []):
        if "from" not in z:
            add("bass_drop", z["start"], 0.25)

    level = float(plan.get("sfxLevel", 1.0))
    for c in plan.get("sfx", []):  # SFX tambahan manual dari plan
        add(c["name"], c["start"], c.get("volume", 0.4))
    gap = float(plan.get("sfxMinGap", 0.0))
    if gap > 0:  # buang efek yang berdempetan (yang lebih keras dipertahankan)
        kept: list[dict] = []
        for c in sorted(cues, key=lambda c: (-c["volume"], c["start"])):
            if all(abs(c["start"] - k["start"]) >= gap for k in kept):
                kept.append(c)
        cues = kept
    for c in cues:
        c["volume"] = round(c["volume"] * level, 3)
    return sorted(cues, key=lambda c: c["start"])


def pick_music(root: Path, mood: str) -> str | None:
    if mood == "none":
        return None
    own = root / "public" / "music" / mood
    if own.is_dir():
        files = sorted([p for p in own.iterdir() if p.suffix.lower() in (".mp3", ".wav", ".m4a", ".ogg")])
        if files:
            return f"music/{mood}/{files[0].name}"
    synth = root / "public" / "music" / f"synth_{mood}.mp3"
    if synth.exists():
        return f"music/synth_{mood}.mp3"
    raise PlanError(f"musik mood '{mood}' tidak ada. Jalankan: python pipeline/run.py setup")


def build_props(root: Path, job: str) -> tuple[dict, list[str]]:
    jd = root / "public" / "work" / job
    meta = json.loads((jd / "meta.json").read_text(encoding="utf-8"))
    plan = json.loads((jd / "plan.json").read_text(encoding="utf-8"))
    words = json.loads((jd / "words.json").read_text(encoding="utf-8"))
    sentences = json.loads((jd / "sentences.json").read_text(encoding="utf-8"))
    duration = meta["duration"]

    import stock

    # sambungan klip di video mentah (take per klip) — dideteksi sekali, disimpan di meta
    if meta.get("person") and "cuts" not in meta and meta.get("source") and Path(meta["source"]).exists():
        import media

        print("  deteksi sambungan klip...")
        meta["cuts"] = media.detect_cuts(Path(meta["source"]))
        (jd / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    cuts = [] if plan.get("cutFx") is False else meta.get("cuts", [])
    has_face = bool(meta.get("person"))
    warnings = validate(plan, duration, lucide_icons(root))
    hook_rules(plan, has_face)
    warnings += hook_check(plan, words, duration, has_face)
    bgs = sorted(plan.get("backgrounds", []), key=lambda b: b["start"])
    for i, b in enumerate(bgs):
        if not (0 <= b["start"] < b["end"]):
            raise PlanError(f"background[{i}]: start/end tidak valid")
        b["end"] = min(b["end"], duration)
        if not (b.get("file") or b.get("query") or b.get("motion")):
            raise PlanError(f"background[{i}]: isi 'file' (footage kamu), 'motion' (spotlight/neon/particles), atau 'query'")
        if b.get("motion") and b["motion"] not in MOTION_BG:
            raise PlanError(f"background[{i}]: motion '{b['motion']}' tidak dikenal. Pilihan: {sorted(MOTION_BG)}")
    import footage

    fdir = Path(meta.get("footage_dir") or root / "input" / "footage")
    footage.resolve_files(root, job, fdir, bgs, warnings, "background")
    footage.resolve_files(root, job, fdir, [b for b in plan["broll"] if b["type"] in ("photo", "phone")], warnings, "broll")
    for b in plan["broll"]:
        if b["type"] in ("photo", "phone") and not b.get("src"):
            raise PlanError(f"broll {b['type']} di {b['start']} dtk butuh 'file' (nama file di folder footage)")
    footage.resolve_files(root, job, fdir, [c for c in plan.get("cutaways", []) if c.get("file")], warnings, "cutaway", kind_key="media")
    stickers = plan.get("stickers", []) or []
    for i, st in enumerate(stickers):
        if not st.get("icon") and not st.get("file") and not st.get("src"):
            raise PlanError(f"sticker[{i}]: butuh 'icon' (nama lucide) atau 'file' (foto di folder footage)")
        if st.get("pos") and st["pos"] not in ("bl", "br", "tl", "tr", "ml", "mr"):
            raise PlanError(f"sticker[{i}]: pos '{st['pos']}' tidak dikenal (bl/br/tl/tr/ml/mr)")
    footage.resolve_files(root, job, fdir, [x for x in stickers if x.get("file")], warnings, "sticker", kind_key="media")
    cws_sorted = sorted(plan.get("cutaways", []), key=lambda c: c["start"])
    for a, b in zip(cws_sorted, cws_sorted[1:]):  # disambung langsung → tanpa celah wajah
        if abs(b["start"] - a["end"]) <= 0.05:
            a["chainOut"] = True
            b["chainIn"] = True
    # pembicara tampil sebentar banget di antara dua cutaway = transisi jelek
    MIN_FACE = 1.2
    edges = [(0.0, 0.0)] + [(c["start"], c["end"]) for c in cws_sorted] + [(duration, duration)]
    for (a0, a1), (b0, b1) in zip(edges, edges[1:]):
        gap = b0 - a1
        if 0.02 < gap < MIN_FACE:
            warnings.append(f"GAP: wajah cuma tampil {gap:.2f} dtk ({a1:.2f}–{b0:.2f}) — sambung cutaway-nya langsung "
                            f"(end = start berikutnya) atau beri jarak ≥ {MIN_FACE} dtk")
    # sambungan klip: tertutup bila terjadi saat cutaway tampil penuh (bukan di transisi keluarnya)
    cut_fx = []
    for t in cuts:
        cov = next((c for c in cws_sorted if c["start"] - 0.06 <= t <= c["end"] - 0.25), None)
        if cov:
            continue
        near = next((c for c in cws_sorted if abs(c["end"] - t) < 0.6 or abs(c["start"] - t) < 0.6), None)
        if near:
            warnings.append(f"CUT: sambungan klip {t:.2f} dtk mepet ujung cutaway {near['start']}–{near['end']} → "
                            f"geser start ≤ {t - 0.05:.2f} atau end ≥ {t + 0.3:.2f} supaya tertutup")
        cut_fx.append(t)
    plan["_cutFx"] = cut_fx
    # kutipan: foto tokoh dihapus latarnya (AI) -> PNG transparan
    for c in plan.get("cutaways", []):
        if c["kind"] == "quote" and c.get("cutout", True):
            import matte

            if c.get("media") == "video":
                raise PlanError(f"quote {c['start']} dtk: file harus foto, bukan video")
            stem = Path(c["src"]).stem + ("-" + "-".join(f"{v:g}" for v in c["crop"]) if c.get("crop") else "")
            dst = jd / "media" / f"{stem}-cutout.png"
            print(f"  hapus latar foto: {c['file']}") if not dst.exists() else None
            c["cw"], c["ch"] = matte.cutout(root, fdir / c["file"], dst, c.get("crop"))
            c["cutoutSrc"] = f"work/{job}/media/{dst.name}"
    # logos: salin PNG logo apa adanya (transparansi tetap)
    for c in plan.get("cutaways", []):
        if c["kind"] == "logos":
            import shutil

            (jd / "media").mkdir(parents=True, exist_ok=True)
            srcs = []
            for f in c["files"]:
                src = fdir / f
                if not src.exists():
                    raise PlanError(f"logos {c['start']} dtk: file '{f}' tidak ditemukan di {fdir}")
                dst = jd / "media" / ("logo-" + re.sub(r"[^a-z0-9]+", "-", src.stem.lower()) + src.suffix.lower())
                if not dst.exists() or dst.stat().st_mtime < src.stat().st_mtime:
                    shutil.copyfile(src, dst)
                srcs.append(f"work/{job}/media/{dst.name}")
            c["logoSrcs"] = srcs
    backgrounds, bg_warns = stock.resolve(root, job, bgs)
    warnings += bg_warns
    # screenshot (contain) harus terbaca: jangan ditimpa B-roll/headline
    for bg in bgs:
        if bg.get("fit") != "contain":
            continue
        for b in plan["broll"] + plan.get("headlines", []):
            if b["start"] < bg["end"] - 0.3 and b["end"] > bg["start"] + 0.3:
                warnings.append(f"screenshot '{bg.get('file')}' ({bg['start']}-{bg['end']} dtk) tertimpa grafik di {b['start']} dtk — geser salah satunya")
    # gabungkan motion yang sama dan bersambung (supaya animasinya tidak mulai ulang)
    merged: list[dict] = []
    for b in backgrounds:
        prev = merged[-1] if merged else None
        if prev and b.get("motion") and prev.get("motion") == b["motion"] and abs(prev["end"] - b["start"]) < 0.05:
            prev["end"] = b["end"]
        else:
            merged.append(dict(b))
    backgrounds = merged
    person = meta.get("person")
    vo_only = bool(meta.get("audioOnly"))
    if not person and not vo_only:
        raise PlanError("Data badan belum ada. Jalankan ulang: python pipeline/run.py prepare ...")
    pills = plan.get("pills") or ([plan["pill"]] if plan.get("pill") else [])
    for k, pill in enumerate(pills):
        pill.setdefault("start", 0)
        pill["end"] = min(pill.get("end", duration), duration)
        if not pill.get("text") or not (0 <= pill["start"] < pill["end"]):
            raise PlanError(f"pills[{k}]: isi 'text', 'start', 'end' yang valid")
        for n in pill.get("notes", []):
            if not n.get("text") or not (n["start"] < n["end"]):
                raise PlanError(f"pills[{k}].notes: tiap catatan butuh text/start/end")
            if len(n["text"]) > 26:
                warnings.append(f"FRAME: pill note '{n['text']}' > 26 huruf, bisa terpotong")
    logo = None
    brand = BRANDS[plan.get("brand", "pribadi")] if plan.get("brand", "pribadi") in BRANDS else None
    if brand is None:
        raise PlanError(f"brand '{plan.get('brand')}' tidak dikenal. Pilihan: {sorted(BRANDS)}")
    logo_cfg = plan["logo"] if "logo" in plan else brand["logo"]
    if logo_cfg and not (root / logo_cfg["file"]).exists() and "logo" not in plan:
        logo_cfg = None  # logo brand belum ada di folder footage
    if logo_cfg:
        import shutil

        plan["logo"] = logo_cfg
        lf = Path(plan["logo"]["file"])
        lf = lf if lf.is_absolute() else root / lf
        if not lf.exists():
            raise PlanError(f"logo tidak ditemukan: {lf}")
        dst = jd / ("logo" + lf.suffix.lower())
        if not dst.exists() or dst.stat().st_mtime < lf.stat().st_mtime:
            shutil.copy2(lf, dst)
        logo = {"src": f"work/{job}/{dst.name}", "height": int(plan["logo"].get("height", 100))}
    zooms = plan.get("zooms") or auto_zooms(sentences, plan["broll"], plan.get("emphasis", []))
    if has_face and plan.get("hook"):
        zooms = hook_zoom(zooms)
    music_cfg = plan.get("music", {})
    music_src = pick_music(root, music_cfg.get("mood", "serius"))

    props = {
        "fps": FPS,
        "width": 1080,
        "height": 1920,
        "durationInFrames": int(round(duration * FPS)),
        "voice": f"work/{job}/voice.wav",
        "person": person,
        "pills": pills,
        "logo": logo,
        "cutFx": cut_fx,
        "palette": plan.get("palette", brand["palette"]),
        "style": plan.get("style", "editorial"),
        "stickers": plan.get("stickers", []) or [],
        "headWidth": float(plan.get("headWidth", 0.38)),
        "backgrounds": backgrounds,
        "defaultBackground": plan.get("defaultBackground", "spotlight"),
        "words": words,
        "sentences": sentences,
        "zooms": zooms,
        "headlines": plan.get("headlines", []),
        "stepTracker": plan.get("stepTracker"),
        "broll": plan["broll"],
        "cta": plan.get("cta"),
        "captions": {"enabled": plan.get("captions", True)},
        "music": {"src": music_src, "volume": float(music_cfg.get("volume", 0.4))} if music_src else None,
        "sfx": sfx_cues(plan),
        "progressBar": plan.get("progressBar", False),
        "cutaways": plan.get("cutaways", []),
        "hook": {"text": plan["hook"]["text"], "end": float(plan["hook"].get("end", HOOK_FACE_SEC))} if plan.get("hook") else None,
        "logoFrom": HOOK_FACE_SEC if has_face else 0.0,
    }
    (jd / "props.json").write_text(json.dumps(props, ensure_ascii=False, indent=1), encoding="utf-8")
    return props, warnings
