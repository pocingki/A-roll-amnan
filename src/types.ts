import type { AnimScene } from "./broll/anim";
// Semua waktu dalam DETIK (bukan frame). Konversi ke frame dilakukan di komponen.

export type Word = { w: string; s: number; e: number };
export type Sentence = { text: string; s: number; e: number };

export type Zoom = { start: number; end: number; scale: number; from?: number }; // from: mulai dari skala ini lalu turun/naik ke `scale` (punch-in hook)

export type Headline = {
  start: number;
  end: number;
  number?: number; // angka besar, mis. 1
  total?: number; // jumlah poin, untuk penanda 1—2—3
  kicker?: string; // teks kecil di atas judul
  title: string; // judul neon
  icon?: string; // nama ikon lucide (PascalCase), mis. "Zap"
  badge?: string; // label di bawah ikon, mis. "Tips"
};

export type StepTracker = {
  start: number;
  end: number;
  steps: string[]; // label tiap langkah, dari atas ke bawah = langkah 1..n
  marks: number[]; // detik saat langkah ke-i (index) mulai aktif
  title?: string;
};

type BrollBase = {
  start: number;
  end: number;
  heading?: string; // teks di atas grafik
};

export type Broll =
  | (BrollBase & {
      type: "stat";
      value: number;
      prefix?: string;
      suffix?: string;
      label: string;
      icon?: string;
    })
  | (BrollBase & {
      type: "checklist";
      items: string[];
      times?: number[]; // detik muncul tiap item (opsional)
      mode?: "check" | "cross" | "number";
    })
  | (BrollBase & {
      type: "locations";
      items: { name: string; status?: string; tone?: "neon" | "amber" | "red" | "white" }[];
      times?: number[];
    })
  | (BrollBase & {
      type: "timeline";
      stages: string[];
      active: number; // index tahap yang disorot
      caption?: string;
    })
  | (BrollBase & {
      type: "warning";
      title: string;
      items?: string[];
      icon?: string;
    })
  | (BrollBase & {
      type: "compare";
      left: { title: string; items?: string[]; good?: boolean };
      right: { title: string; items?: string[]; good?: boolean };
    })
  | (BrollBase & {
      type: "statement";
      text: string;
      highlight?: string[]; // kata yang diberi warna neon
    })
  | (BrollBase & {
      type: "icons";
      items: { icon: string; label: string }[];
      times?: number[];
    })
  | (BrollBase & {
      type: "photo"; // kartu foto, mis. orang yang dibahas / screenshot berita
      src: string;
      label?: string; // nama / judul di pita neon
      caption?: string; // keterangan kecil
      focus?: string; // object-position CSS, default "50% 25%" (wajah)
      contain?: boolean; // true = gambar utuh (screenshot), false = isi penuh kartu
      blur?: number; // px blur foto (sensor wajah, mis. 28); nama tetap tampil
    })
  | (BrollBase & {
      type: "anim"; // animasi ilustrasi sesuai ucapan (rumah terbakar, sekolah diperbaiki, cap disetujui, ...)
      scene: AnimScene;
      beats?: number[]; // detik aksi utama adegan
      tags?: { at: number; text: string }[]; // pita teks yang berganti
      texts?: Record<string, string>;
      count?: number;
    })
  | (BrollBase & {
      type: "phone";
      src: string; // path di dalam public/, gambar atau video
      caption?: string;
    });

export type SfxCue = { src: string; start: number; volume: number };

export type Cta = { start: number; end: number; text: string; sub?: string; icon?: string };

// Badan yang sudah dipotong dari latar (video transparan) + ukuran kepala (0..1 dari frame video).
export type Person = {
  src: string;
  width: number;
  height: number;
  headTop: number;
  faceCx: number;
  headW: number;
};

// Label rubrik gaya newsroom (pill merah di atas), mis. "EKONOMI 2027", + catatan kecil di sampingnya.
export type Pill = {
  text: string;
  start: number;
  end: number;
  notes?: { text: string; start: number; end: number }[];
};

export type MotionBgStyle = "spotlight" | "neon" | "particles" | "paper";

export type Background = {
  start: number;
  end: number;
  motion?: MotionBgStyle; // latar motion grafik buatan kode
  src?: string; // atau foto/video stok (path di public/)
  kind?: "image" | "video";
  dur?: number; // durasi klip video (detik), untuk loop
  dim?: number; // 0..1, penggelapan supaya teks terbaca (default 0.3)
  fit?: "cover" | "contain"; // contain = tampil utuh (screenshot berita) di depan versi buramnya
};

// ---- Cutaway: potongan layar penuh, pembicara tidak tampil (gaya referensi shafinacademy) ----
export type Transition = "cut" | "flash" | "zoom" | "whip" | "glitch" | "bar";
// stiker gaya editorial: ikon lucide atau foto (src) berbingkai putih, miring, bergoyang pelan
export type Sticker = {
  start: number;
  end: number;
  icon?: string;
  src?: string; // path di public/ (diisi pipeline dari `file`)
  round?: boolean; // foto dipotong lingkaran (orang)
  pos?: "bl" | "br" | "tl" | "tr" | "ml" | "mr";
  size?: number; // px, default 230
  label?: string;
  blur?: number;
};
export type KineticLine = {
  text: string;
  style?: "big" | "small" | "script" | "block" | "highlight"; // block = kapital kondensasi; highlight = teks gelap di blok warna
  color?: "white" | "neon" | "red" | "amber";
  at?: number; // detik muncul (absolut); default merata
};
export type Cutaway = {
  start: number;
  end: number;
  kind: "footage" | "kinetic" | "object" | "quote" | "logos" | "anim";
  in?: Transition;
  out?: Transition;
  // footage (berita, video, foto) — juga dipakai sebagai latar buram untuk kinetic/object
  src?: string;
  media?: "image" | "video";
  dur?: number;
  fit?: "cover" | "contain";
  focus?: [number, number]; // titik zoom 0..1 (mis. judul berita)
  zoom?: number; // skala akhir push-in (default 1.08 cover, 1.35 bila ada focus)
  source?: string; // teks kecil "Sumber: ..."
  dim?: number;
  marks?: { box: [number, number, number, number]; at?: number }[]; // stabilo di kalimat berita: [x,y,w,h] pecahan gambar
  page?: "light" | "dark"; // warna halaman berita (stabilo multiply di putih, screen di gelap)
  chainIn?: boolean; // diisi pipeline: menyambung langsung dari cutaway sebelumnya (wajah tidak boleh terlihat)
  chainOut?: boolean; // diisi pipeline: langsung disambung cutaway berikutnya
  mw?: number; // ukuran media asli (diisi pipeline)
  mh?: number;
  // kinetic
  lines?: KineticLine[];
  frame?: boolean; // bingkai sudut
  align?: "center" | "left"; // rata kiri = gaya editorial
  tilt?: number; // kemiringan kartu (derajat), mis. -3
  // object
  icon?: string;
  label?: string;
  tone?: "neon" | "red" | "amber" | "white";
  // quote: foto tokoh + kutipan di sampingnya (src = foto)
  quote?: string; // isi omongan; *kata* = highlight blok warna
  name?: string; // nama tokoh
  role?: string; // jabatan, teks kecil
  cutout?: boolean; // default true: latar foto dihapus (AI)
  crop?: [number, number, number, number]; // pilih satu orang dari foto ramai [x,y,w,h] pecahan
  cutoutSrc?: string; // diisi pipeline
  cw?: number;
  ch?: number;
  side?: "left" | "right"; // posisi foto (default kiri, kutipan di kanan)
  // logos: logo (partai/merek) berganti satu per satu di tengah layar
  files?: string[]; // nama file logo di folder footage
  logoSrcs?: string[]; // diisi pipeline
  names?: string[]; // label kecil di bawah tiap logo (opsional)
  times?: number[]; // detik tiap logo muncul (default: dibagi rata)
  // anim: animasi ilustrasi layar penuh (lihat src/broll/anim.tsx)
  scene?: AnimScene;
  beats?: number[];
  tags?: { at: number; text: string }[];
  texts?: Record<string, string>;
  count?: number;
};

export type RenderProps = {
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  voice: string; // path di dalam public/
  person: Person | null; // null = mode VO (suara saja, layar penuh motion grafik)
  palette?: "neon" | "yellow" | "pas"; // warna aksen (default neon hijau)
  style?: "editorial" | "classic"; // gaya tampilan (default editorial)
  stickers?: Sticker[]; // stiker ikon/foto berbingkai putih di sudut
  logo?: { src: string; height: number } | null; // logo channel tengah atas
  cutFx?: number[]; // detik sambungan klip yang diberi transisi zoom-blur (diisi pipeline)
  pills?: Pill[]; // label rubrik; boleh beberapa kali muncul
  headWidth: number; // lebar kepala yang diinginkan, pecahan lebar layar (mis. 0.40)
  backgrounds: Background[];
  defaultBackground: MotionBgStyle;
  words: Word[];
  sentences: Sentence[];
  zooms: Zoom[];
  headlines: Headline[];
  stepTracker?: StepTracker | null;
  broll: Broll[];
  cta?: Cta | null;
  captions: { enabled: boolean };
  music: { src: string; volume: number } | null;
  sfx: SfxCue[];
  progressBar: boolean;
  cutaways: Cutaway[];
  showSafeZones?: boolean; // hanya untuk cek (still --safe): tampilkan area UI TikTok
  hook?: { text: string; end: number } | null; // teks hook besar dari frame 0 (≤ 8 kata)
  logoFrom?: number; // logo channel baru tampil setelah detik ini (0–3 dtk = wajah saja)
};
