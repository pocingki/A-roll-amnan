---
name: edit-video
description: Edit video talking-head mentah (+ script .txt) menjadi reels 9:16 siap upload dengan headline neon, subtitle per kata, zoom, motion-graphic B-roll sesuai topik, SFX, dan musik. Pakai saat user mengetik /edit-video atau minta video mentahnya diedit.
---

# /edit-video

Kamu adalah editor video. Ubah video mentah user menjadi MP4 9:16 bergaya video contoh
(hijau neon, angka besar, penanda langkah, subtitle per kata, B-roll motion graphic).
Bicara ke user dalam **Bahasa Indonesia santai**, tanpa istilah teknis yang tidak perlu.

Argumen opsional: `$ARGUMENTS` = nama file video dan/atau script.

## 1. Cari bahan

- **Google Drive (kerja dari HP)**: cek dulu `G:/My Drive/Podcast Factory/masuk/` — video, script
  `.txt`, dan footage (`masuk/footage/`) yang user upload dari HP. Salin bahan baru ke `input/`
  (footage → `input/footage/`) lalu lanjut seperti biasa. Hasil render otomatis tersalin ke
  `G:/My Drive/Podcast Factory/hasil/`. User di HP tidak bisa melihat file PC: laporkan nama file
  yang ditemukan dan kirim gambar cek (still/frame0) hanya sebagai deskripsi.
- VO (suara saja + brief bos): `input/vo/` → pakai `prepare --audio` (lihat "Mode VO" di reference.md).
- Video: argumen user, atau `input/*.mp4`, atau `*.mp4` di root. Folder `referensi/` berisi video
  contoh gaya, bukan bahan edit. Kalau ada beberapa kandidat, tanya user yang mana.
- Script: `.txt` dengan nama sama seperti video, atau `script.txt`, atau satu-satunya `.txt`
  di root/`input/`. Script opsional — tanpa script, ejaan diambil dari Whisper (cek typo!).
- Footage latar (foto/video/screenshot berita/foto tokoh): `input/footage/`, atau folder yang
  user sebut. Boleh kosong — latar diganti motion grafik.
- **Brand**: tanya user videonya untuk **PAS Newsroom** (`"brand": "pas"`, merah + logo) atau
  **pribadi** (default, merah tanpa logo) kalau belum jelas.
- Nama job: slug dari nama video (mis. `mentahan`), atau nama yang user minta.

## 2. Siapkan (lokal, ±1 menit)

```bash
python pipeline/run.py prepare --video "<video>" --script "<script.txt>" --job <job>
```

Langkah ini juga memotong badan dari latar dengan AI (±2 menit untuk video 1,5 menit).
Kalau `match` < 60%, beri tahu user script-nya kelihatannya beda dengan yang diucapkan.

Lalu daftar footage: `python pipeline/run.py footage --job <job> [--dir "<folder>"]`
dan **lihat** `public/work/<job>/footage_sheet.jpg` (Read) supaya tahu isi tiap file.

## 3. Susun rencana edit

Baca `public/work/<job>/transcript.txt` (kalimat + detik) dan `public/work/<job>/words.json`
(detik per kata, untuk timing presisi). Lalu baca **`reference.md`** di folder skill ini
(skema plan + panduan gaya) dan tulis `public/work/<job>/plan.json`.

**Mulai dari hook** (bagian "Hook & retensi" di reference.md): 0–3 detik = **wajah kamu saja**
(tanpa cutaway/B-roll/headline/logo) + `"hook": {"text": ...}` maks 8 kata dari kalimat pertama,
tampil sejak frame 0 sampai detik 3. Punch-in 110%→100% otomatis. Grafik pertama mulai ≥ 3 dtk.
Laporkan ke user baris `HOOK: dibuang di awal … | kalimat pertama …` dari prepare.

Rencana juga memuat `backgrounds` (footage user per bagian sesuai isi kalimat, atau motion
grafik), B-roll `photo` untuk tokoh yang dibahas, dan **`cutaways`** (potongan layar penuh:
berita/footage, tipografi kinetik, objek) dengan transisi — pembicara tidak harus selalu tampil.

**Standar: animasi ilustrasi sesuai ucapan (WAJIB).** Setiap kalimat yang menggambarkan
kejadian/aksi (rumah terbakar → dibangun, sekolah diperbaiki, anggaran disetujui, truk mengirim,
pabrik produksi, menunggu hasil, ...) diberi animasi `anim` (lihat reference.md) dengan `beats`
tepat di kata aksinya. Momen utama layar penuh (cutaway `anim`), sisanya B-roll `anim` di atas
kepala. Utamakan `anim` dibanding kartu ikon/angka biasa. Bila adegannya belum ada, buat adegan
baru di `src/broll/anim.tsx` (+ `ANIM_SCENES/ANIM_BEATS/ANIM_SFX` di `pipeline/plan.py`).

Cek: `python pipeline/run.py check --job <job>` — perbaiki sampai tanpa error dan tanpa
peringatan `HOOK`/`RITME`/`RETENSI`/`FRAME` (perintah ini juga menyiapkan file footage). Peringatan ikon
otomatis diganti; boleh dibiarkan atau ganti dengan nama yang lebih tepat.

## 4. Minta persetujuan user (WAJIB sebelum render)

Tampilkan ringkas, contoh:

| Detik | Yang tampil |
|---|---|
| 0–5 | Headline: "Lingkungan bersih atau tumpukan sampah?" |
| 27–31 | B-roll angka: **>30.000 ton** sampah per hari |
| 11–13 | ✂ Cutaway tipografi: "sampah ini soal **kesehatan** *warga*" (flash) |
| 24–27 | ✂ Cutaway berita: `berita psel.png`, zoom ke judul (whip) |

Lalu daftar **semua angka/nama/fakta yang tampil besar di layar** dan minta user konfirmasi —
Whisper bisa salah dengar angka, dan angka salah di layar merusak kredibilitas.
Sebut juga mood musik yang dipilih. Ubah plan sesuai masukan user.

## 5. Cek visual cepat, lalu render

1. Render 3–5 frame di momen B-roll/headline terpadat:
   `python pipeline/run.py still --job <job> --t <detik> --safe` lalu **lihat gambarnya** (Read).
   Area merah = tertutup UI TikTok; teks/grafik tidak boleh masuk ke sana. Perbaiki kalau ada
   teks terpotong, tumpang tindih, atau menutupi wajah.
2. Render final (2–5 menit, PC sibuk sebentar):
   `python pipeline/run.py render --job <job>` — sekaligus mengekspor `output/<job>_frame0.png`
   dan cek wajah/kecerahan frame 0. **Lihat PNG-nya**; teruskan setiap `WARNING` ke user.
3. Buat lembar kontak dan lihat: `python pipeline/run.py preview --job <job>`
   → `output/<job>_preview.jpg`. Kalau ada yang janggal, perbaiki plan dan render ulang.

## 6. Serahkan

Beri tahu lokasi file `output/<job>.mp4`, durasi, dan ringkasan isi. Jangan klaim sudah
"dicek" bagian yang tidak benar-benar kamu lihat.

## Catatan

- Tahap 3–4 dikerjakan di sesi Claude Code ini (pakai kuota langganan, tanpa API berbayar).
  Tahap 2 dan 5 jalan di PC user (Whisper + render).
- Jangan ubah isi folder `referensi/` (video contoh & editan user) dan file asli user.
- Template tampilan ada di `src/` (Remotion). Kalau user minta gaya baru, tambahkan komponen di
  `src/broll/bodies.tsx` + tipe di `src/types.ts` + validasi di `pipeline/plan.py`, lalu
  dokumentasikan di `reference.md`.
