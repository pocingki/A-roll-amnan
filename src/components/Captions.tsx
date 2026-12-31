import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Broll, Word, Cutaway } from "../types";
import { C, FONT, FONT_CAP, INK, SAFE, ST, txt } from "../theme";

type Group = { words: Word[]; s: number; e: number };

const MAX_WORDS = 4;
const MAX_CHARS = 24;

export const groupWords = (words: Word[], maxWords = MAX_WORDS, maxChars = MAX_CHARS): Group[] => {
  const groups: Group[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) groups.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e });
    cur = [];
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    const chars = cur.reduce((n, x) => n + x.w.length + 1, 0) + w.w.length;
    const gap = prev ? w.s - prev.e : 0;
    if (cur.length >= maxWords || chars > maxChars || gap > 0.35) flush();
    cur.push(w);
    if (/[.,!?;:]$/.test(w.w)) flush();
  });
  flush();
  // tiap grup tampil sampai grup berikutnya mulai (maks +0.4 dtk setelah kata terakhir)
  groups.forEach((g, i) => {
    const next = groups[i + 1];
    g.e = next ? Math.min(next.s, g.e + 0.4) : g.e + 0.4;
  });
  return groups;
};

export const Captions: React.FC<{ words: Word[]; broll: Broll[]; cutaways: Cutaway[]; top: number; hideUntil?: number }> = ({ words, broll, cutaways, top: baseTop, hideUntil = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const groups = useMemo(() => (ST.editorial ? groupWords(words, 3, 20) : groupWords(words)), [words]);
  // 0–3 dtk (selama teks hook): subtitle disembunyikan, hanya hook yang tampil
  if (t < hideUntil) return null;
  const g = groups.find((g) => t >= g.s && t < g.e);
  if (!g) return null;

  const cur = broll.find((b) => t >= b.start && t < b.end);
  if (cur?.type === "statement") return null;
  // saat cutaway: kinetic = teksnya sudah tampil besar → subtitle disembunyikan;
  // footage/objek = pembicara tidak tampil → subtitle turun ke bawah (di atas zona caption TikTok)
  const cw = cutaways.find((c) => t >= c.start && t < c.end);
  if (cw?.kind === "kinetic" || cw?.kind === "quote" || cw?.kind === "logos" || cw?.lines?.length) return null; // teks besar sudah tampil
  const top = cw ? Math.max(SAFE.bottom - 150, baseTop) : baseTop;
  const pop = spring({ frame: frame - Math.round(g.s * fps), fps, config: { damping: 14, stiffness: 220 }, durationInFrames: 8 });

  if (ST.editorial) {
    // gaya editorial: pil putih kecil, huruf kapital hitam, kata aktif di kotak warna aksen
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: top + 18, left: SAFE.left, right: SAFE.right, display: "flex", justifyContent: "center" }}>
          <div
            style={{
              display: "flex",
              gap: 12,
              alignItems: "center",
              background: "#fff",
              borderRadius: 16,
              padding: "10px 22px",
              boxShadow: "0 10px 26px rgba(0,0,0,0.35)",
              transform: `scale(${interpolate(pop, [0, 1], [0.86, 1])})`,
              opacity: interpolate(pop, [0, 1], [0, 1]),
              fontFamily: FONT_CAP,
              fontWeight: 800,
              fontSize: 44,
              lineHeight: 1.1,
              textTransform: "uppercase",
              color: INK,
              whiteSpace: "nowrap",
            }}
          >
            {g.words.map((w, i) => {
              const active = t >= w.s && (i === g.words.length - 1 ? t < g.e : t < g.words[i + 1].s);
              return (
                <span key={i} style={active ? { background: C.neon, color: C.onAccent, borderRadius: 8, padding: "0 10px", margin: "0 -6px" } : {}}>
                  {w.w.replace(/[.,!?;:]+$/, "")}
                </span>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top,
          left: SAFE.left,
          right: SAFE.right,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0 16px",
          transform: `scale(${interpolate(pop, [0, 1], [0.82, 1])})`,
          opacity: interpolate(pop, [0, 1], [0, 1]),
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 54,
          lineHeight: 1.15,
          textAlign: "center",
        }}
      >
        {g.words.map((w, i) => {
          const active = t >= w.s && (i === g.words.length - 1 ? t < g.e : t < g.words[i + 1].s);
          return (
            <span
              key={i}
              style={{
                color: active ? txt(C.neon) : C.white,
                transform: `scale(${active ? 1.05 : 1})`,
                display: "inline-block",
                // palet monoText: kata aktif diberi blok highlight warna aksen
                ...(C.monoText && active ? { background: C.neon, borderRadius: 10, padding: "0 12px", margin: "0 -12px" } : {}),
                WebkitTextStroke: "8px rgba(0,0,0,0.9)",
                paintOrder: "stroke fill",
                textShadow: active ? `0 0 28px ${C.neonGlow}` : "0 6px 18px rgba(0,0,0,0.6)",
              }}
            >
              {w.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
