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
  neon: "#C8FF2E",
  neonDeep: "#8BD400",
  neonGlow: "rgba(200,255,46,0.55)",
  bg: "#050706",
  panel: "#101412",
  panelEdge: "rgba(200,255,46,0.25)",
  white: "#FFFFFF",
  muted: "rgba(255,255,255,0.72)",
  amber: "#FFB020",
  red: "#FF4D4D",
};

export const toneColor = (tone?: string) =>
  tone === "amber" ? C.amber : tone === "red" ? C.red : tone === "white" ? C.white : C.neon;

// Zona aman TikTok/Reels (px di kanvas 1080x1920). Atas: tab "Mengikuti/Untuk Anda"
// (patokan: logo di editan referensi user, y≈270). Bawah: caption + nama profil. Kanan: tombol.
export const SAFE = { top: 290, bottom: 1440, left: 60, right: 150 };

// bayangan gelap di belakang teks: terbaca di atas latar apa pun
export const SHADOW = "0 3px 6px rgba(0,0,0,0.9), 0 0 24px rgba(0,0,0,0.75)";

export const sec = (s: number, fps: number) => Math.round(s * fps);
