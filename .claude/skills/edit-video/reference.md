# Referensi plan.json

Semua waktu dalam **detik** (ambil dari `words.json`). Durasi video ada di `meta.json`.
Contoh lengkap yang sudah teruji: `examples/plan-psel.json` di folder skill ini.

## Struktur

```jsonc
{
  "title": "judul internal",
  "music": { "mood": "serius" | "semangat" | "santai" | "none", "volume": 0.4 },
  "headWidth": 0.40,           // lebar kepala = 40% lebar layar (badan di bawah, seperti referensi)
  "defaultBackground": "spotlight",   // latar motion bila tidak ada entri backgrounds
  "backgrounds": [ ... ],      // latar di belakang badan, berganti sesuai isi (lihat bawah)
  "captions": true,            // subtitle per kata (default true)
  "progressBar": true,         // garis progres neon di atas (default true)
  "sfxLevel": 1.0,             // pengali volume semua SFX
  "emphasis": [ { "start": 2.45, "end": 3.75, "scale": 1.3 } ],  // zoom tegas + bass drop; tambah "from": 1.08, "scale": 1.0 = zoom out pelan (tanpa bass drop)
  "zooms": null,               // biarkan kosong → punch-in otomatis tiap kalimat bergantian
  "headlines": [ ... ],
  "stepTracker": null,
  "broll": [ ... ],
  "cta": { "start": 49, "end": 53.8, "text": "Simpan video ini", "sub": "biar nggak lupa", "icon": "Bookmark" },
  "sfx": [ { "name": "riser", "start": 10.2, "volume": 0.3 } ]   // tambahan manual (opsional)
}
```

### style — gaya tampilan (default `"editorial"`, koreksi user 29-12-2026)
- **Semua tulisan Inter Bold, lurus** (tidak ada yang miring/serif/italic), warna merah brand, badan dipotong AI.
- **Tanpa `pill`** (label di atas layar) dan **tanpa `stickers`** (kotak putih berikon) — jangan dipakai.
- Headline: pengantar kecil di label putih + judul kapital di blok merah/hitam bergantian (tanpa ikon).
- Subtitle: pil putih kecil, maks 3 kata, kata aktif di kotak merah.
- Footage `fit: "contain"` (berita/screenshot) jadi polaroid lurus di atas kertas abu-abu, kredit `source` di pil hitam.
- **Perbanyak animasi ilustrasi berkarakter manusia** (`anim`, lihat tabel) — kecuali user minta porsi lain
  (mis. "animasi 30% saja, sisanya muka, fakta, foto/video").
- Foto tokoh **tidak diblur** kecuali user minta.
- `"style": "classic"` = gaya lama (neon, Anton).

**Latar `"motion": "paper"`**: kertas abu-abu + sobekan merah/hitam — pakai bergantian dengan `spotlight`
(mis. tiap pergantian poin) supaya mirip referensi.

**Transisi `"bar"`**: garis merah vertikal menyapu layar (khas referensi) — utamakan untuk masuk/keluar
footage berita & kutipan; `cut` untuk sambungan langsung.

### brand — gaya akun (TANYA user di awal: PAS Newsroom atau pribadi?)
Dua brand sama-sama: teks putih/hitam, highlight & motion grafik merah #B41E27.
- `"brand": "pribadi"` (default): tanpa logo — akun pribadi user.
- `"brand": "pas"`: PAS Newsroom — plus logo putih PAS di tengah atas (batas bawah tab TikTok). Tulisan VO PAS: lugas, objektif,
  tanpa "bukan X, tapi Y", tanpa em-dash, tanpa ajakan komentar.
- Boleh ditimpa manual: `"palette": "neon"|"pas"|"yellow"`, `"logo": {file, height}` atau `false`.

### Badan & latar
Badan sudah dipotong otomatis dari latar aslinya (AI) dan selalu tampil di bawah layar; kepala
mulai kira-kira di tengah layar. Setengah atas layar = ruang headline & motion grafik.
`headWidth` 0.34–0.42 (default 0.38). Lebih kecil = badan lebih kecil, ruang grafik lebih luas.

### Mode VO (suara saja, tanpa pembicara)
`prepare --audio "input/vo/<file>.mp3" --script <script.txt>` → `meta.audioOnly = true`, tidak
ada badan di layar. Grafik memakai area y=290..±1200, subtitle di bawahnya. Karena tidak ada
wajah untuk "kembali", isi hampir seluruh durasi dengan B-roll/headline/cutaway berselang-seling
(jarak antar-cutaway boleh < 3 dtk). `headWidth`/`zooms` tidak berpengaruh banyak.
Bila `vo.txt` berisi brief + script, ambil kalimat ucapan saja ke `public/work/<job>/script_vo.txt`.

### pill — label rubrik gaya newsroom (opsional)
```json
"pill": { "text": "EKONOMI 2027", "start": 0, "end": 52,
          "notes": [ { "text": "Hambalang · 21 Des 2026", "start": 0.3, "end": 17.5 } ] }
```
Pill merah di kiri atas (tetap tampil di atas cutaway); `notes` = teks putih kecil di sampingnya
(≤ 26 huruf supaya satu baris). Headline/B-roll otomatis turun 96 px selama pill tampil.

### Zona aman TikTok (otomatis)
Semua teks & grafik ditaruh di antara y=290 (di bawah tab "Untuk Anda"; patokan logo di editan
user) dan atas kepala; kanan 150 px dikosongkan untuk tombol like/komentar. Subtitle tepat di
atas kepala, jadi tidak tertimpa caption & nama profil TikTok di bawah. Karena ruangnya ±600 px,
tulis teks pendek. Cek dengan `still --safe` (area merah = tertutup UI TikTok).

### backgrounds — latar di belakang badan
```json
{ "start": 0,    "end": 5.6,  "motion": "spotlight" },
{ "start": 5.6,  "end": 17.4, "file": "tumpukan sampah.mp4", "from": 3 },
{ "start": 17.4, "end": 23.7, "file": "berita psel.jpg", "fit": "contain" },
{ "start": 23.7, "end": 31.2, "file": "tpa.jpg", "dim": 0.35 }
```
- `file`: footage user di `input/footage/` (lihat daftar & lembar kontak dari perintah
  `footage`). **Lihat dulu `footage_sheet.jpg`** supaya tahu isi tiap file, lalu cocokkan dengan
  kalimat yang sedang diucapkan. Satu file boleh dipakai lebih dari sekali.
  - `fit`: `cover` (default, penuh layar, foto pakai zoom pelan) atau `contain` (tampil utuh di
    area atas dengan latar buram — untuk **screenshot berita, judul artikel, dokumen, tweet,
    grafik**). Saat `contain`, **jangan pasang B-roll/headline di waktu yang sama** (biar
    screenshot terbaca); subtitle tetap jalan.
  - `from`: detik mulai potongan video (default 0). `dim`: penggelapan 0–1 (default 0.3).
- `motion`: `paper` (kertas abu-abu editorial), `spotlight` (ruangan gelap + lampu sorot + kertas melayang — cocok untuk pembuka/
  penutup/berita), `neon` (gradasi hijau + grid), `particles` (titik neon melayang).
- `query` (opsional, butuh `PEXELS_API_KEY`): kata kunci bahasa Inggris untuk stok Pexels.
  Tanpa key → otomatis jadi motion. Utamakan `file` dari user.
- Ganti latar mengikuti pergantian topik, tiap segmen 4–12 detik, tanpa celah (celah = latar
  default). Pakai motion di pembuka (0–5 dtk) dan saat B-roll padat teks (checklist panjang).
- **Kontras:** saat headline/B-roll tampil, latar foto/video otomatis diburamkan & digelapkan,
  panel grafik berdasar gelap pekat, semua teks berbayangan. Tetap hindari footage yang
  dominan hijau neon di belakang grafik hijau; naikkan `dim` (0.45–0.6) untuk footage terang/ramai.
- Bagian tanpa footage yang cocok: pakai motion (jangan paksakan footage yang tidak nyambung).

### cutaways — potongan layar penuh (pembicara tidak tampil)
Gaya referensi `referensi/shafinacademy9_*.mp4`: video sering **cut** dari pembicara ke layar
penuh lain lalu kembali. Pembicara TIDAK harus selalu tampil.
```json
"cutaways": [
  { "start": 11.05, "end": 13.4, "kind": "kinetic", "in": "flash", "out": "zoom", "frame": true,
    "lines": [ { "text": "sampah ini soal", "style": "small", "at": 11.1 },
               { "text": "kesehatan", "style": "big", "at": 12.14 },
               { "text": "warga", "style": "script", "color": "neon", "at": 12.56 } ] },
  { "start": 23.7, "end": 26.9, "kind": "footage", "file": "berita psel.png", "fit": "contain",
    "focus": [0.3, 0.25], "source": "Sumber: kompas.com", "in": "whip" },
  { "start": 30.0, "end": 32.0, "kind": "footage", "file": "tpa bantar gebang.mp4", "from": 4 },
  { "start": 15.9, "end": 17.4, "kind": "object", "icon": "Recycle", "label": "dikelola", "tone": "neon", "in": "zoom" }
]
```
**Jenis**
- `footage`: berita/screenshot (`fit: "contain"` → tampil utuh, latar buram, push-in ke `focus`
  [x,y] 0..1 = letak judul/kalimat penting; `zoom` skala akhir, default 1.35), atau video/foto
  suasana (`fit: "cover"`, default; `from` = detik mulai potongan video). `source` = kredit kecil.
  `lines` (opsional, sama seperti kinetic) = teks besar di bagian bawah footage — dipakai untuk
  **hook di detik 0** (foto tokoh + teks hook sekaligus). Subtitle disembunyikan saat ada lines.
  **Stabilo (WAJIB untuk screenshot berita):** `marks: [{ "box": [x, y, lebar, tinggi], "at": detik }]`
  = sapuan highlighter merah di kalimat berita yang **sesuai dengan yang sedang diucapkan**.
  `box` pecahan 0..1 dari gambar asli — **lihat gambarnya (Read)** lalu ukur per baris teks
  (1 box per baris; kalimat 2 baris = 2 box). `at` = detik kata itu diucapkan (words.json),
  default berurutan mulai 0,6 dtk. `page`: `"light"` (default, halaman putih) / `"dark"`
  (halaman gelap, teks putih). Pastikan `focus`/`zoom` tidak membuat baris yang distabilo
  keluar bingkai. 1–3 baris per screenshot, jangan semua.
  → **Setiap kali kalimat menyebut berita/data/dokumen/tokoh dan ada footage-nya, cut ke situ.**
- `kinetic`: tipografi layar penuh dari kata yang diucapkan (subtitle otomatis disembunyikan).
  `lines[]` maks 4–5. **Isi baris HARUS kata yang benar-benar diucapkan di rentang waktu itu**
  (cek words.json) — jangan menambah kalimat/angka yang belum atau tidak diucapkan. **Batas huruf per baris (wajib, supaya tidak keluar frame):** `block` ≤ 9,
  `big` ≤ 14, `script` ≤ 16, `highlight` ≤ 14, `small` ≤ 24 — lebih panjang → pecah jadi 2 baris (`check` memberi
  peringatan `FRAME`). Ukuran huruf otomatis dibatasi lebar 620 px di tengah area aman, bingkai
  sudut ikut merapat; jangan menaikkan ukuran font di `Cutaway.tsx` melebihi batas itu. `style`: `small` (pengantar), `big` (kata utama),
  `script` (huruf sambung miring — 1 kata aksen), `highlight` (teks gelap di atas blok warna
  ala stabilo — pengganti `script` bila user tidak mau tulisan sambung; warna blok = `color`), `block` (KAPITAL kondensasi — kata paling keras,
  mis. angka/"PALSU"/"BAHAYA"). `color`: white/neon/red/amber — 1 warna aksen per kartu, merah
  untuk hal negatif. `at` = detik kata itu diucapkan (words.json) → baris muncul tepat saat
  diucapkan. `frame: true` = bingkai sudut. Boleh `file` untuk latar buram.
  → Untuk hook, kalimat kunci, angka besar, pertanyaan retoris, punchline.
- `anim`: **animasi ilustrasi sesuai ucapan** (layar penuh). Juga bisa sebagai B-roll
  `{"type": "anim", ...}` di atas kepala (lebih kecil — pakai layar penuh untuk momen utama).
  **Kalau kalimat menggambarkan kejadian/aksi yang ada adegannya, WAJIB pakai anim** (permintaan
  user: "rumah terbakar → animasi rumah terbakar lalu dibangun"). `scene` + `beats` (detik
  kata aksinya diucapkan, dari words.json) + `tags` (pita teks berganti, ≤ 16 huruf):
  | scene | beats | isi |
  |---|---|---|
  | `house-fire-rebuild` | [terbakar, dibangun] | rumah → api + asap → runtuh → derek membangun → rumah jadi ✓ |
  | `school-repair` | [diperbaiki, anak-anak] | sekolah jendela pecah → palu + percikan → kaca baru → anak masuk |
  | `budget-stamp` | [angka, disetujui] | kertas anggaran, angka muncul, cap jatuh. `texts`: title, date, amount, sub, stamp |
  | `calendar` | [mulai] | halaman kalender berganti 1..`count`. `texts.unit` (default "bulan") |
  | `truck-delivery` | [tiba] | truk datang, muatan ikon keluar. `texts.icons` = "Tractor,Shovel,Sprout" (nama lucide) |
  | `factory` | [pekerja1, pekerja2] | pabrik berasap, ban berjalan (sagu/produk), pekerja muncul |
  | `house-wait` | – | rumah setengah jadi + perancah + jam pasir + "?" (menunggu hasil) |
  | `evidence-swap` | [ditukar, label berganti] | kantong barang bukti: tangan bersarung masuk, isi sabu → gula batu + tawas, label flip. `texts`: before, after |
  | `police-lineup` | [jumlah, dibawa] | polisi muncul satu-satu + angka hitung sampai `count`, gedung datang, barisan berjalan. `texts.place` |
  | `evidence-missing` | [tampil, dicari] | kantong `texts.label` di sebelah kantong kosong bergaris putus + "?", kaca pembesar mencari. `texts.missing` |
  | `court-gavel` | [ketuk] | meja pengadilan + barang bukti, palu mengetuk + gelombang. `texts`: label, place |
  | `hold-promise` | [masyarakat muncul, pegang] | gelembung omongan (`texts.quote`, `who`) ditarik turun ke genggaman "SAYA" (`me`) + barisan `crowd` — sudut pandang "kita pegang omongan itu" |
  | `wealth-vs-salary` | [gaji, harta naik] | batang `left` (GAJI SETAHUN) kecil + garis batas, batang `right` (KENAIKAN HARTA) tumbuh jauh melewatinya + kantong uang. `texts.mult` (mis. "10×") muncul besar setelahnya |
  | `door-missing` | [UU ada, nggak dipasang] | gedung `texts.law` (UU PERAMPASAN ASET), daun pintu jatuh → kusen kosong garis putus `texts.missing` (HARTA TAK WAJAR), kantong uang lewat bebas |
  | `number-drop` | [angka awal, angka akhir] | batang tinggi `texts.from` (label `fromLabel`) → panah turun → batang pendek `to` (label `toLabel`), tinggi sebanding. `texts.unit` = judul di atas (mis. "IPMS MBG") |
  | `kitchen-prep` | [kompor, menu, cek1, cek2, cek3] | meja dapur + kompor menyala + uap, papan `texts.menu`, lalu daftar `texts.checks` ("Stok beras,Sanitasi,Jadwal masak") dicentang satu per satu di beats[2..] |
  | `harbor-build` | [patok, kapal sandar, pekerja] | laut + dermaga tumbuh, palu memukul patok pertama (gelombang), kapal datang & sandar, pekerja lokal muncul di dermaga |
  | `tv-news` ⬆ | [angka muncul, penonton bertanya] | TV "LIVE" + ticker berjalan, `texts.headline` besar di layar; 2 warga menunjuk & tanda tanya |
  | `family-table` ⬆ | [makanan datang, gembira] | keluarga duduk di meja makan di bawah lampu, piring kosong + "?" → nasi lauk beruap → angkat tangan, hati melayang |
  | `deal-handshake` ⬆ | [uang menumpuk, salaman] | dua pihak (`texts.left/right`) berjalan bertemu, tumpukan uang tumbuh + `texts.amount`, salaman dengan kilau |
  | `lng-plant` ⬆ | [produksi, kapal berangkat, tiba] | kilang: tangki terisi + api suar + `texts.prod`; kapal LNG (`texts.share`) berlayar ke pulau bendera (`texts.dest`) |
  | `long-road` ⬆ | [sampai tahap, tahap berikut…] | pekerja berhelm berjalan di jalan bertiang tahapan (`texts.stages` dipisah koma, `texts.reach` = indeks tahap yang dicapai), sisanya redup |
  | `worker-crowd` | [hitung] | barisan pekerja berhelm berjalan + angka `texts.count` menghitung naik, `texts.unit` |
  | `local-economy` | [direkrut, usaha tumbuh] | warga dapat helm proyek (`texts.left`), warung tumbuh + koin (`texts.right`) |
  | `thanks-workers` | [orang 1..4] | 4 orang (`texts.labels` dipisah koma) muncul & melambai; `texts.kind: "masjid"` = warga berpeci/berhijab |
  | `leaked-list` ⬆ | [daftar muncul, nomor terisi, hasil sama] | kartu `texts.left` berisi `count` nomor (nama disensor) → kartu `texts.right` identik + ✓ + "=" + `texts.match` |
  | `midnight-meeting` ⬆ | [diskors, hasil diumumkan, bukan voting] | jendela bulan + jam ke tengah malam, orang duduk di meja rapat, `texts.skors`, papan bar `texts.board`, kotak `texts.vote` dicoret |
  | `data-edit` ⬆ | [perintah, data diubah, lolos] | monitor `texts.boss` + gelembung `texts.order`; formulir `texts.form` (`texts.items` koma) ✗→✓ "TIDAK MEMENUHI SYARAT"→"MEMENUHI SYARAT"; pegawai `texts.worker` mengetik; `texts.lolos` |
  | `staff-order` ⬆ | [bisik, pasal masuk] | `texts.boss` membisiki `texts.staff` (`texts.whisper`), kertas `texts.pasal`/`pasalSub` diselipkan ke dokumen `texts.doc` |
  | `knock-ignored` ⬆ | [ketuk1..n, diabaikan] | `texts.who` (rambut abu, kacamata) mengetuk pintu `texts.door`, hitungan 1x..nx (+`texts.year`), lalu `texts.ignored` + angkat bahu |
  | `world-react` ⬆ | [bicara 1&2, bicara 3, negara 4 pelan] | 4 tokoh berbendera di podium (`texts.labels` koma; bendera ru/cn/my/id), layar "AS → Kuba" (`texts.title`); gelembung `texts.left`, `texts.mid`, lalu gelembung abu kecil `texts.right` + keringat |
  | `loud-soft` ⬆ | [teriak, raksasa datang, bisik] | `texts.me` pakai toa teriak `texts.loud` ke `texts.small`; raksasa `texts.big` masuk, toa jatuh, karakter mengecil + bisikan `texts.soft` |
  | `mosque-gather` ⬆ | [berkumpul, saling bantu] | warga berpeci/berhijab berjalan ke masjid (`texts.gather`), kotak bantuan berpindah tangan + hati (`texts.help`) |
  | `mosque-coop` ⬆ | [produksi, distribusi, penerima] | masjid (`texts.left`) + pekerja mengemas kotak (`texts.prod`) → mobil bak ke toko `texts.store` (`texts.dist`) → penerima berhijab (`texts.who`) + hati |
  | `mosque-kiosk` ⬆ | [kios dibangun, rapi, tenang] | kios berdiri di serambi masjid (`texts.kiosk`), garis pembatas + ✓ (`texts.tidy`), orang beribadah duduk dengan cahaya lembut (`texts.calm`) |

  ⬆ = kanvas tinggi (karakter besar) — pakai sebagai **cutaway layar penuh**, tanpa `tags`.
  Semua karakter memakai komponen `Human` di `src/broll/anim2.tsx` (berjalan, melambai, duduk, helm/peci/hijab).
  Gaya default: **Inter Bold, semua tulisan lurus (tidak miring), tanpa label atas (`pill`), tanpa `stickers`**.
  Adegan baru: tambah di `src/broll/anim.tsx` + `ANIM_SCENES/ANIM_BEATS/ANIM_SFX` di `pipeline/plan.py`.
  ```json
  { "start": 12.75, "end": 20.4, "kind": "anim", "scene": "house-fire-rebuild", "in": "whip",
    "beats": [16.18, 16.84], "tags": [ { "at": 14.24, "text": "578 rumah" }, { "at": 18.78, "text": "Rp300 miliar" } ] }
  ```
- `logos`: **logo berganti satu per satu** di kartu putih tengah layar (logo lama naik keluar,
  logo baru masuk dari bawah + bunyi pop, titik penanda di bawahnya). Pakai saat kalimat menyebut
  sekumpulan partai/merek/lembaga, mis. "partai yang menentukan siapa yang duduk" → logo partai
  DPR bergantian. `files` = daftar file logo (PNG, boleh subfolder: `partai/pdip.png`),
  `times` = detik tiap logo muncul (default dibagi rata; ≥ 0,25 dtk per logo, logo pertama
  muncul ±0,3 dtk setelah start supaya kartu tidak kosong), `names` (opsional) = label di bawah
  logo menggantikan titik, `lines` = teks di atas kartu (kata yang diucapkan, ≤ 22 huruf/baris).
  Logo partai DPR 2024–2029 tersimpan di `input/footage/partai/` (pdip, golkar, gerindra,
  nasdem, pkb, pks, pan, demokrat; sumber Wikipedia). Subtitle disembunyikan.
  ```json
  { "start": 42.75, "end": 47.8, "kind": "logos", "in": "whip",
    "files": ["partai/pdip.png", "partai/golkar.png", "partai/gerindra.png"],
    "times": [43.05, 44.5, 45.3],
    "lines": [ { "text": "nanti partai", "style": "small", "at": 44.5 },
               { "text": "yang memilih", "style": "highlight", "at": 45.3 } ] }
  ```
- `quote`: **foto tokoh + kutipan di sampingnya** — pakai setiap kali kalimat berbentuk
  "<tokoh> bilang / menyebut / menuduh / mengatakan ...". `file` = foto tokoh (wajah jelas,
  potret lebih bagus), `quote` = isi omongan diringkas ≤ 110 huruf (`*kata*` = blok highlight,
  1–2 kata), `name`, `role` (jabatan), `source` (kredit foto), `focus` [x,y] titik wajah,
  `side` = posisi foto `left` (default, pilihan user: foto kiri, kutipan kanan) / `right`.
  **Latar foto otomatis dihapus (AI)** → tokoh berdiri UTUH di atas panel merah (tidak boleh terpotong). Foto ramai (rapat dll.) → `crop: [x, y, w, h]` pecahan untuk memilih satu orang
  (lihat fotonya dulu); foto kecil/buram hasilnya ikut buram → minta foto potret yang tajam.
  `cutout: false` = foto utuh dalam kartu (mis. foto suasana, bukan orang).
  Durasi ≥ 2.5 dtk (kata muncul berurutan sampai ±55% durasi). Subtitle disembunyikan.
  Kutipan harus sesuai fakta/ucapan asli — jangan mengarang kata-kata tokoh.
  ```json
  { "start": 6.95, "end": 11.2, "kind": "quote", "in": "whip", "file": "prabowo.jpg",
    "quote": "LSP ingin menjatuhkan pemerintah dan *membunuh* saya",
    "name": "Prabowo Subianto", "role": "Presiden RI", "source": "Foto: Setpres" }
  ```
- `object`: ikon lucide raksasa berputar 3D + label `[ label ]`. Untuk benda/konsep tunggal
  (uang → `Banknote`, listrik → `Zap`, sampah → `Trash`, rumah sakit → `Hospital`).

**Transisi** `in` / `out`: `bar` (sapuan garis merah — utama di gaya editorial), `flash` (kilat putih + impact, default masuk), `zoom` (default keluar),
`whip` (geser cepat — cocok ke footage/berita), `glitch` (hal negatif/mengejutkan), `cut`.
SFX transisi otomatis. Variasikan, jangan pakai yang sama berturut-turut.

**Sambungan klip & jeda wajah (WAJIB — `check` memberi peringatan `CUT` / `GAP`)**
- User merekam **take per klip** lalu disambung. Sambungan dideteksi otomatis (`meta.cuts`).
  Taruh cutaway **di sambungan**: `start` ≤ sambungan − 0.05 atau `end` ≥ sambungan + 0.3
  (sambungan harus terjadi saat cutaway tampil penuh, bukan saat transisi keluarnya).
- Sambungan yang tidak tertutup cutaway otomatis diberi transisi zoom-blur singkat (`cutFx`).
- **Jangan biarkan wajah tampil < 1.2 dtk** di antara dua cutaway — sambung langsung
  (`end` = `start` berikutnya, `out: "cut"`) atau beri jarak ≥ 1.2 dtk.

**Ritme**
- Cutaway 20–45% durasi, tiap 1–4 detik (kinetic 1.5–3.5, footage berita 2.5–5).
- Jarak antar-cutaway ±3–10 detik — kembali ke pembicara di antaranya.
- Cutaway menutupi layar penuh → **jangan** di waktu yang sama dengan B-roll/headline/CTA
  (`check` memberi peringatan). Dibagi: grafik informasi → B-roll; penekanan & bukti → cutaway.
- Buka video dengan cutaway (hook) bila kalimat pertama kuat.

### headlines — teks besar di atas (gaya video contoh 1)
```json
{ "start": 0.15, "end": 5.5, "number": 1, "total": 3, "kicker": "Trik pertama",
  "title": "Matikan tanda dibaca", "icon": "EyeOff", "badge": "Trik" }
```
- `number` + `total` → angka besar + penanda 1—2—3 (untuk konten bernomor).
- Tanpa `number` → hanya kicker + judul + ikon (untuk hook / poin penting).
- Judul ≤ 30 karakter supaya tetap besar. Kicker ≤ 25 karakter.
- Jangan tumpang tindih dengan B-roll (B-roll menutupi layar penuh).

### stepTracker — panel langkah (gaya video contoh 2)
```json
{ "start": 3.0, "end": 58.0, "title": "Optimasi profil", "steps": ["Foto jelas", "Nama + keyword", "Bio 3 baris"],
  "marks": [3.2, 18.5, 35.0] }
```
`marks[i]` = detik saat langkah ke-i mulai dibahas. Pakai untuk tutorial 3–7 langkah yang panjang;
jangan dipakai bersamaan dengan headline bernomor.

### broll — motion grafik di area atas
Field umum: `type`, `start`, `end`, `heading` (teks di atas, ≤ 34 karakter).
Grafik tampil di area atas (di atas kepala) dan otomatis diperkecil agar muat; badan tetap
terlihat. Karena ruangnya terbatas: checklist/lokasi maks 5 item, icons maks 3, teks item pendek.

| type | Field | Kapan dipakai |
|---|---|---|
| `stat` | `value` (angka), `prefix`, `suffix`, `label`, `icon` | Angka penting → hitung naik |
| `checklist` | `items[]`, `times[]`, `mode`: check/cross/number | Syarat, tips, daftar ≤ 4 |
| `icons` | `items[{icon,label}]`, `times[]` | 2–4 konsep / alur A→B→C |
| `locations` | `items[{name,status,tone}]`, `times[]` | Daftar kota/tempat + status. tone: neon/amber/red/white |
| `timeline` | `stages[]`, `active` (index), `caption` | Tahapan / progres proyek |
| `warning` | `title`, `items[]`, `icon` | Risiko, bahaya, "tapi..." |
| `compare` | `left{title,items,good}`, `right{...}` | Mitos vs fakta, salah vs benar |
| `statement` | `text`, `highlight[]` | Kalimat kunci / penutup (subtitle otomatis disembunyikan) |
| `photo` | `file`, `label`, `caption`, `focus`, `contain` | **Orang yang dibahas** (foto tokoh + nama di pita neon), logo instansi, screenshot kecil. `focus` = posisi CSS (default "50% 25%" = wajah). `contain: true` untuk screenshot. `blur` (px, mis. 28) = **sensor wajah** — untuk orang yang dituduh/disebut namanya tapi belum terbukti (hindari UU ITE); nama tetap tampil di pita |
| `phone` | `file` (footage), `caption` | Rekaman layar HP / screenshot aplikasi |

`times[]` = detik munculnya tiap item → samakan dengan detik kata itu diucapkan (lihat words.json).
Tanpa `times`, item muncul merata.

### Ikon
Nama ikon **lucide** dalam PascalCase. Daftar lengkap ada di `public/work/_icons.txt` (grep
dulu!). Yang sering dipakai: `Trash`, `Recycle`, `Leaf`, `Zap`, `Factory`, `Truck`, `HeartPulse`,
`ShieldCheck`, `EyeOff`, `Wind`, `Hourglass`, `Bookmark`, `MapPin`, `TrendingUp`, `Banknote`,
`Users`, `Lightbulb`, `Target`, `Rocket`, `Clock`, `Smartphone`, `MessageCircle`, `CircleCheck`,
`CircleX`, `TriangleExclamationPoint`, `CloudFog`, `Flame`, `Droplets`, `House`, `GraduationCap`.

## Hook & retensi (WAJIB — susun hook PALING DULU sebelum bagian lain)

Penonton memutuskan scroll atau tidak dalam ±1–3 detik. `check` memberi peringatan `HOOK`,
`RITME`, `RETENSI` — perbaiki semuanya (atau jelaskan ke user kenapa dibiarkan).

**A. Detik 0 – 3: hentikan jempol** (aturan user — `check` menolak plan yang melanggar)
1. **Frame 0 = wajah pembicara.** Tidak boleh ada intro, logo, layar gelap, atau grafik di
   0–3 detik: **tidak ada cutaway, B-roll, headline, pill, stepTracker yang mulai < 3 dtk**
   (PlanError). Logo channel (brand `pas`) otomatis baru tampil di detik 3.
2. **Teks hook WAJIB**: `"hook": { "text": "Barang bukti narkoba di kantor polisi jadi *GULA?*" }`
   — **maks 8 kata**, besar, di area aman di atas kepala, terlihat penuh **sejak frame 0 sampai
   detik 3** (`end`, default 3). `*kata*` = disorot kotak warna aksen. Ukuran huruf otomatis.
   Isi: konflik/taruhan, pertanyaan penasaran, angka mengejutkan, janji manfaat, atau
   kontra-intuitif — ambil dari kata yang memang diucapkan di kalimat pertama.
   **Subtitle otomatis disembunyikan selama hook (0 – `hook.end`)** — di layar hanya teks hook;
   subtitle per kata baru muncul setelah detik 3. Tidak perlu ditulis di plan.
3. **Punch-in otomatis**: zoom 110% di frame 0 → kembali 100% di detik 1,5, lalu tetap 100%
   sampai detik 3 (zoom kalimat/emphasis lain baru mulai setelah detik 3). Tidak perlu ditulis.
4. **Jeda diam di awal dipotong otomatis** saat `prepare` (salinan `public/work/<job>/source_trim.mp4`,
   file asli tidak diubah; `--no-trim` untuk mematikan). `prepare` & `render` melaporkan
   `HOOK: dibuang di awal X dtk | kalimat pertama: "..."` → **sampaikan ke user**.
5. **Cek frame 0**: `render` mengekspor `output/<job>_frame0.png` dan memberi
   `WARNING` bila wajah tidak terdeteksi atau terlalu gelap (juga: `run.py frame0 --job <job>`).
   Lihat PNG-nya, laporkan ke user.
6. **Bukti cepat**: footage/berita yang mendukung klaim hook tampilkan segera setelah detik 3
   (≤ 10 detik pertama). Animasi/cutaway pembuka pindah ke ≥ 3 dtk.
7. **Open loop**: hook memunculkan pertanyaan yang jawabannya baru datang belakangan.
   Jangan habiskan jawaban di 3 detik pertama.
8. Jangan: sapaan ("halo guys", "di video ini"), judul pelan fade-in. Kalau video mentah dibuka
   sapaan (peringatan `HOOK`), beri tahu user dan sarankan potong/rekam ulang awalnya.
   Mode VO (tanpa wajah): aturan 1–5 tidak berlaku — buka dengan grafik/teks besar di detik 0.

**B. Sepanjang video: jangan beri alasan pergi**
7. **Perubahan visual tiap ≤ 4 detik** (maks 5 — `RITME`): cutaway, B-roll, headline, item
   muncul, ganti latar, atau emphasis zoom.
8. **Re-hook tiap 8–15 detik**: kalimat "tapi...", "masalahnya...", "yang lebih parah..." →
   headline/kinetic + SFX. Wajib ada satu di tengah video (35–65% durasi — `RETENSI`).
9. **Pertanyaan bernomor** (1—2—3) membuat penonton menunggu poin berikutnya.
10. **Penutup**: pertanyaan ke penonton (memancing komentar) + CTA singkat; boleh kinetic yang
    mengulang kata kunci hook (loop ke awal).

Di tabel persetujuan (langkah 4 SKILL), tulis baris hook secara rinci (detik 0–3 per elemen).

## Panduan gaya (ikuti kecuali user minta lain)

1. **Detik 0–3 = hook** — ikuti bagian "Hook & retensi" di atas.
2. **B-roll 35–55% durasi**, tiap B-roll 3–9 detik, mulai tepat di awal kalimat/frasa yang
   dibahas (≈0.1 dtk sebelum kata pertama). Beri jeda A-roll ≥ 2 detik di antara B-roll, kecuali
   dua B-roll memang satu rangkaian (boleh menyambung langsung).
3. **Pilih jenis B-roll dari isi kalimat**: angka → `stat`; daftar → `checklist`/`icons`;
   tempat → `locations`; tahap → `timeline`; risiko → `warning`; kontras → `compare`;
   kalimat pamungkas → `statement`. Variasikan, jangan pakai jenis yang sama 2× berturut-turut.
4. **Konten bernomor** (3 tips, 5 langkah): headline `number`/`total` di awal tiap poin, atau
   `stepTracker` untuk tutorial panjang.
5. **Emphasis zoom** 4–8 kali per menit di kata yang ditekankan (1.2–1.4 dtk, scale 1.25–1.3),
   di bagian A-roll saja.
6. **CTA** sekali, di tengah (40–60% durasi) pada bagian A-roll: "Simpan video ini" / "Bagikan ke
   temanmu" / "Follow untuk part 2".
7. **Teks di layar** singkat dan padat (bukan menyalin kalimat utuh), ejaan baku, angka pakai
   format Indonesia (30.000). Angka yang tidak yakin → jangan ditampilkan, tanyakan user.
8. **Musik**: berita/isu sosial/edukasi serius → `serius`; tips/motivasi/jualan → `semangat`;
   cerita/lifestyle → `santai`. User bisa menaruh musik sendiri di `public/music/<mood>/`.
9. SFX dibuat otomatis dari plan (whoosh di transisi, pop di item, ding di checklist, impact di
   angka, riser sebelum headline bernomor). Tambah manual lewat `sfx` hanya bila perlu.
   Nama SFX: whoosh, whoosh_out, pop, ding, riser, impact, tick, glitch, bass_drop.
