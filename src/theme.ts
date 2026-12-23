import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";

const { fontFamily } = loadFont("normal", {
  weights: ["500", "700", "800"],
  subsets: ["latin"],
});

export const FONT = fontFamily;

import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";
import { loadFont as loadScript } from "@remotion/google-fonts/Yellowtail";
export const FONT_BLOCK = loadAnton("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;
export const FONT_SCRIPT = loadScript("normal", { weights: ["400"], subsets: ["latin"] }).fontFamily;

export const C = {
  neon: "#C8FF2E", // warna aksen utama (nama lama "neon"; bisa kuning lewat palet)
  neonDeep: "#8BD400",
  neonGlow: "rgba(200,255,46,0.55)",
  glowSoft: "rgba(160,230,20,0.45)", // cahaya latar di belakang tipografi
  deepRgb: "139,212,0", // untuk gradasi latar: `rgba(${C.deepRgb},a)`
  bgTint: "#13210a",
  bg: "#050706",
  panel: "#101412",
  panelEdge: "rgba(200,255,46,0.25)",
  white: "#FFFFFF",
  muted: "rgba(255,255,255,0.72)",
  amber: "#FFB020",
  red: "#FF4D4D",
  onAccent: "#111111", // warna teks DI ATAS blok aksen
  monoText: false, // true = semua teks hitam/putih, warna aksen hanya untuk blok & grafik
};

// Palet aksen. "neon" = gaya asli (hijau). Dipilih per video lewat plan.json "palette".
export const PALETTES: Record<string, Partial<typeof C>> = {
  neon: {},
  // PAS Newsroom: teks hitam/putih, highlight & motion grafik merah #B41E27
  pas: {
    neon: "#B41E27",
    neonDeep: "#8A141C",
    neonGlow: "rgba(180,30,39,0.6)",
    glowSoft: "rgba(180,30,39,0.45)",
    deepRgb: "180,30,39",
    bgTint: "#1c0507",
    panelEdge: "rgba(180,30,39,0.5)",
    red: "#B41E27",
    onAccent: "#FFFFFF",
    monoText: true,
  },
  yellow: {
    neon: "#FFD500",
    neonDeep: "#E5A800",
    neonGlow: "rgba(255,213,0,0.55)",
    glowSoft: "rgba(255,200,0,0.40)",
    deepRgb: "229,168,0",
    bgTint: "#1f1904",
    panelEdge: "rgba(255,213,0,0.28)",
  },
};
const BASE = { ...C };
export const applyPalette = (name?: string) => Object.assign(C, BASE, PALETTES[name ?? "neon"] ?? {});

// warna untuk TEKS beraksen: putih bila palet monoText
export const txt = (col: string) => (C.monoText && col !== C.muted ? C.white : col);

export const toneColor = (tone?: string) =>
  tone === "amber" ? C.amber : tone === "red" ? C.red : tone === "white" ? C.white : C.neon;

// Zona aman TikTok/Reels (px di kanvas 1080x1920). Atas: tab "Mengikuti/Untuk Anda"
// (patokan: logo di editan referensi user, y≈270). Bawah: caption + nama profil. Kanan: tombol.
export const SAFE = { top: 290, bottom: 1440, left: 60, right: 150 };

// bayangan gelap di belakang teks: terbaca di atas latar apa pun
export const SHADOW = "0 3px 6px rgba(0,0,0,0.9), 0 0 24px rgba(0,0,0,0.75)";

export const sec = (s: number, fps: number) => Math.round(s * fps);
