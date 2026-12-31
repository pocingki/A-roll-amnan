import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, FONT_SERIF, SAFE, SHADOW, ST } from "../theme";

// Teks hook besar di atas kepala, terlihat penuh sejak frame 0 sampai `end` (≈ detik 3).
// `*kata*` = disorot kotak warna aksen. Ukuran huruf otomatis supaya muat di area aman.
type Tok = { w: string; hi: boolean };

const parse = (text: string): Tok[] => {
  const out: Tok[] = [];
  let hi = false;
  for (const part of text.split(/(\*)/)) {
    if (part === "*") {
      hi = !hi;
      continue;
    }
    for (const w of part.split(/\s+/).filter(Boolean)) out.push({ w, hi });
  }
  return out;
};

const wrap = (toks: Tok[], fs: number, maxW: number) => {
  const cw = fs * (ST.editorial ? 0.74 : 0.56); // lebar rata-rata huruf (serif kapital lebih lebar)
  const lines: Tok[][] = [];
  let cur: Tok[] = [];
  let len = 0;
  for (const t of toks) {
    const add = (cur.length ? 1 : 0) + t.w.length + (t.hi ? 1 : 0);
    if (cur.length && (len + add) * cw > maxW) {
      lines.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(t);
    len += (cur.length > 1 ? 1 : 0) + t.w.length + (t.hi ? 1 : 0);
  }
  if (cur.length) lines.push(cur);
  return lines;
};

export const HookText: React.FC<{ text: string; end: number; bottom: number }> = ({ text, end, bottom }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const maxW = 1080 - SAFE.left - SAFE.right;
  const avail = bottom - SAFE.top - 20;
  const toks = parse(text);
  let fs = 112;
  let lines = wrap(toks, fs, maxW);
  while (fs > 56 && (lines.length * fs * 1.12 > avail || lines.length > 3)) {
    fs -= 4;
    lines = wrap(toks, fs, maxW);
  }
  const endF = Math.round(end * fps);
  // frame 0 sudah terbaca penuh: hanya sedikit "settle" skala, lalu hilang cepat di akhir
  const settle = interpolate(frame, [0, 6], [1.06, 1], { extrapolateRight: "clamp" });
  const out = interpolate(frame, [endF - 5, endF], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: SAFE.top + 10,
          left: SAFE.left,
          width: maxW,
          height: avail,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          opacity: out,
          transform: `scale(${settle})`,
          fontFamily: ST.editorial ? FONT_SERIF : FONT,
          fontWeight: 900,
          fontSize: fs,
          lineHeight: ST.editorial ? 1.18 : 1.12,
          textTransform: ST.editorial ? "uppercase" : undefined,
          color: C.white,
          textShadow: SHADOW,
          textAlign: "center",
        }}
      >
        {lines.map((ln, i) => (
          <div key={i} style={{ whiteSpace: "nowrap" }}>
            {ln.map((t, j) => (
              <React.Fragment key={j}>
                {j ? " " : ""}
                {t.hi ? (
                  <span style={{ background: C.neon, color: C.onAccent, padding: ST.editorial ? "0 16px 4px" : "0 14px", borderRadius: ST.editorial ? 4 : 14, textShadow: "none", boxShadow: "0 10px 30px rgba(0,0,0,0.45)", display: ST.editorial ? "inline-block" : undefined, transform: undefined }}>{t.w}</span>
                ) : (
                  t.w
                )}
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
