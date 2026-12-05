# Podcast Factory — Auto Edit Reels

- User berbahasa Indonesia; jawab dalam Bahasa Indonesia santai.
- Alur kerja utama: skill `/edit-video` (`.claude/skills/edit-video/SKILL.md`). Ikuti langkahnya,
  termasuk minta persetujuan rencana + angka di layar sebelum render.
- Video contoh gaya: `alimarel_*.mp4` (jangan diubah/dihapus). File video tidak di-commit.
- Setelah mengubah `src/`, jalankan `npx tsc --noEmit`, lalu cek visual dengan
  `python pipeline/run.py still --job <job> --t <detik>` sebelum render penuh.
- Tipe B-roll baru: `src/types.ts` + `src/broll/bodies.tsx` + `pipeline/plan.py`
  (BROLL_TYPES, SFX otomatis) + dokumentasi di `.claude/skills/edit-video/reference.md`.
