// Semua waktu dalam DETIK (bukan frame). Konversi ke frame dilakukan di komponen.

export type Word = { w: string; s: number; e: number };
export type Sentence = { text: string; s: number; e: number };

export type Zoom = { start: number; end: number; scale: number };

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

export type MotionBgStyle = "spotlight" | "neon" | "particles";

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
export type Transition = "cut" | "flash" | "zoom" | "whip" | "glitch";
export type KineticLine = {
  text: string;
  style?: "big" | "small" | "script" | "block"; // block = huruf kondensasi kapital besar
  color?: "white" | "neon" | "red" | "amber";
  at?: number; // detik muncul (absolut); default merata
};
export type Cutaway = {
  start: number;
  end: number;
  kind: "footage" | "kinetic" | "object";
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
  // kinetic
  lines?: KineticLine[];
  frame?: boolean; // bingkai sudut
  // object
  icon?: string;
  label?: string;
  tone?: "neon" | "red" | "amber" | "white";
};

export type RenderProps = {
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  voice: string; // path di dalam public/
  person: Person;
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
};
