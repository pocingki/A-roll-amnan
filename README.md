# Podcast Factory — Auto Edit Reels

Ubah video talking-head mentah + script `.txt` menjadi **MP4 9:16 siap upload**:
badan dipotong dari latar (AI) lalu ditaruh di depan latar foto/video/motion sesuai topik,
headline neon, subtitle per kata, zoom punch-in, motion grafik di atas kepala,
sound effect, dan musik latar. Semuanya dikerjakan lewat **Claude Code**.

```
video mentah + script.txt
   │  python pipeline/run.py prepare      ← audio bersih, timing kata (Whisper), potong badan (AI)
   ▼
transcript.txt + words.json
   │  Claude Code (/edit-video)           ← baca isi, susun plan.json, minta persetujuan kamu
   ▼
plan.json
   │  python pipeline/run.py render       ← Remotion + mastering audio
   ▼
output/<job>.mp4  (1080×1920, 30 fps, -14 LUFS)
```

## Cara pakai

1. Taruh `video.mp4` dan `video.txt` (script) di folder `input/` (atau di root).
2. Buka Claude Code di folder ini, ketik:
   ```
   /edit-video
   ```
3. Claude menampilkan rencana edit (adegan, angka di layar, musik) → cek dan setujui.
4. Hasil: `output/<nama>.mp4`.

**Biaya:** tidak ada API berbayar. Rencana edit disusun di sesi Claude Code (kuota langganan),
dan render jalan di PC sendiri (±2–5 menit per video 1–2 menit).

### Format script.txt
- Tulis persis seperti yang diucapkan, satu kalimat/ide per baris.
- Baris diawali `#` diabaikan (judul/catatan). Teks `[dalam kurung siku]` juga diabaikan.

## Setup (sekali)

Butuh: **Node.js 20+**, **Python 3.10+**, **ffmpeg** (di PATH), Git. GPU NVIDIA opsional
(mempercepat encode & Whisper).

```powershell
git clone <url-repo-ini>
cd <folder>
powershell -ExecutionPolicy Bypass -File setup.ps1
```

Opsional — Whisper pakai GPU NVIDIA (jauh lebih cepat):
```powershell
python -m pip install --force-reinstall torch --index-url https://download.pytorch.org/whl/cu124
```

### Footage latar (foto/video/screenshot)
Taruh footage untuk latar di `input/footage/` (atau sebut foldernya ke Claude): video B-roll,
foto, screenshot berita, foto tokoh yang dibahas, dll. Nama file yang jelas membantu
(mis. `tumpukan sampah.mp4`, `berita psel kompas.png`, `foto walikota bogor.jpg`).
Claude melihat isinya lalu memasangnya sesuai kalimat yang diucapkan. Footage tidak ikut di-push.

Opsional: latar stok otomatis dari Pexels — isi `PEXELS_API_KEY=...` di file `.env`.

## Perintah manual

| Perintah | Fungsi |
|---|---|
| `python pipeline/run.py setup` | Buat SFX & musik sintetis |
| `python pipeline/run.py prepare --video X.mp4 --script X.txt --job nama` | Siapkan video + timing kata |
| `python pipeline/run.py footage --job nama [--dir folder]` | Daftar footage + lembar kontak |
| `python pipeline/run.py check --job nama` | Validasi `public/work/nama/plan.json` |
| `python pipeline/run.py still --job nama --t 12.5` | Render 1 frame untuk cek cepat |
| `python pipeline/run.py render --job nama` | Render MP4 final |
| `python pipeline/run.py preview --job nama` | Lembar kontak hasil render |
| `npm run studio` | Buka Remotion Studio (preview interaktif di browser) |

## Struktur

```
.claude/skills/edit-video/   perintah /edit-video + panduan gaya & skema plan
pipeline/                    Python: ffmpeg, Whisper, validasi plan, SFX & musik sintetis
src/                         Remotion (React): A-roll, subtitle, headline, B-roll, audio
public/sfx, public/music     aset audio sintetis (bebas hak cipta)
public/work/<job>/           file kerja per video (tidak di-push)
output/                      hasil MP4 (tidak di-push)
```

## Lisensi pihak ketiga
- [Remotion](https://www.remotion.dev/license) — gratis untuk individu & tim ≤ 3 orang;
  perusahaan lebih besar butuh lisensi berbayar.
- Ikon [Lucide](https://lucide.dev) (ISC), font Plus Jakarta Sans (OFL), Whisper (MIT).
- Pemotong badan: [Robust Video Matting](https://github.com/PeterL1n/RobustVideoMatting)
  (GPL-3.0; model diunduh otomatis ke `models/` saat pertama dipakai, tidak ikut di-push).
- Latar stok: [Pexels License](https://www.pexels.com/license/) (gratis, termasuk komersial).
