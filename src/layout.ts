import type { Person } from "./types";

// Posisi badan: kepala selebar `headWidth` x lebar layar, wajah di tengah horizontal,
// bagian bawah video menempel ke bawah layar (seperti editan referensi).
export const personBox = (p: Person, headWidth: number, W = 1080, H = 1920) => {
  const width = (headWidth * W) / Math.max(0.05, p.headW);
  const height = (width * p.height) / p.width;
  const left = W / 2 - p.faceCx * width;
  const top = H - height;
  const headTopPx = top + p.headTop * height;
  const headPx = p.headW * width;
  const faceY = headTopPx + headPx * 0.6;
  return { width, height, left, top, headTopPx, faceY, chinY: headTopPx + headPx * 1.25 };
};
