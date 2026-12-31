import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Broll } from "../types";
import { C, FONT, SAFE, SHADOW , ST, FONT_SERIF, INK } from "../theme";
import { BrollBody } from "./bodies";
import { animHeight } from "./anim";

// Perkiraan tinggi asli (px) tiap grafik di bodies.tsx, untuk menghitung skala agar pas di area atas.
const designHeight = (b: Broll): number => {
  switch (b.type) {
    case "stat":
      return 640;
    case "checklist":
      return b.items.length * 175 + 40;
    case "locations":
      return b.items.length * 150;
    case "icons":
      return Math.ceil(b.items.length / (b.items.length === 4 ? 2 : 3)) * 400;
    case "timeline":
      return b.stages.length * 150;
    case "warning":
      return 520 + (b.items?.length ? 110 : 0);
    case "compare":
      return 380 + Math.max(b.left.items?.length ?? 0, b.right.items?.length ?? 0) * 60;
    case "statement":
      return Math.ceil(b.text.length / 18) * 115;
    case "phone":
      return 1080;
    case "anim":
      return animHeight({ ...b, compact: true });
    case "photo":
      return 620 + (b.label ? 50 : 0) + (b.caption ? 60 : 0);
  }
};

// Motion grafik di area ATAS layar (di atas kepala). Badan tetap terlihat di bawah.
export const BrollScene: React.FC<{ b: Broll; areaBottom: number; topOffset?: number; centered?: boolean }> = ({ b, areaBottom, topOffset = 0, centered = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = Math.round((b.end - b.start) * fps);
  const enter = interpolate(frame, [0, 9], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const exit = interpolate(frame, [dur - 7, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const head = spring({ frame: frame - 4, fps, config: { damping: 14 } });

  const top0 = SAFE.top + topOffset; // turun bila ada pill rubrik di atas
  const headingTop = top0;
  const bodyTop = b.heading ? top0 + (b.heading.length > 26 ? 150 : 100) : top0;
  const avail = Math.max(300, areaBottom - bodyTop);
  // muat tinggi area DAN lebar zona aman (desain grafik selebar ±960 px)
  const fit = Math.min(1, avail / designHeight(b), (1080 - SAFE.left - SAFE.right) / 960);

  if (centered) {
    // mode VO: judul + grafik sebagai satu blok di TENGAH layar (simetris terhadap y=960)
    const headH = b.heading ? (b.heading.length > 26 ? 150 : 100) : 0;
    const maxH = 2 * (areaBottom - 960);
    const f = Math.min(1, (maxH - headH) / designHeight(b), (1080 - 2 * SAFE.right) / 960);
    return (
      <AbsoluteFill style={{ fontFamily: FONT, opacity: Math.min(enter, exit), pointerEvents: "none" }}>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(3,6,5,0.88) 0%, rgba(3,6,5,0.75) 55%, rgba(3,6,5,0.45) 100%)" }} />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textShadow: SHADOW, transform: `translateY(${interpolate(enter, [0, 1], [80, 0])}px)` }}>
          {b.heading ? (
            <div style={{ height: headH, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: `0 ${SAFE.right}px`, color: C.white, fontSize: b.heading.length > 26 ? 52 : 60, fontWeight: 800, lineHeight: 1.1, opacity: head }}>
              {ST.editorial ? <EdHeading text={b.heading} /> : b.heading}
            </div>
          ) : null}
          <div style={{ height: designHeight(b) * f, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ transform: `scale(${f * interpolate(exit, [0, 1], [1.06, 1])})` }}>
              <BrollBody b={b} />
            </div>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ fontFamily: FONT, opacity: Math.min(enter, exit), pointerEvents: "none" }}>
      {/* gelapkan area atas supaya grafik terbaca di atas foto/video latar */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(3,6,5,0.88) 0%, rgba(3,6,5,0.78) ${Math.round((areaBottom / 1920) * 80)}%, rgba(3,6,5,0) ${Math.round((areaBottom / 1920) * 100) + 8}%)`,
        }}
      />
      {b.heading ? (
        <div
          style={{
            position: "absolute",
            top: headingTop,
            left: SAFE.left,
            right: SAFE.right,
            textAlign: "center",
            color: C.white,
            fontSize: b.heading.length > 26 ? 52 : 60,
            fontWeight: 800,
            lineHeight: 1.1,
            textShadow: SHADOW,
            opacity: head,
            transform: `translateY(${interpolate(head, [0, 1], [30, 0])}px)`,
          }}
        >
          {ST.editorial ? <EdHeading text={b.heading} /> : b.heading}
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: SAFE.left,
          right: SAFE.right,
          top: bodyTop,
          height: avail,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textShadow: SHADOW,
          transform: `translateY(${interpolate(enter, [0, 1], [120, 0])}px)`,
        }}
      >
        <div style={{ transform: `scale(${fit * interpolate(exit, [0, 1], [1.06, 1])})` }}>
          <BrollBody b={b} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// judul kecil B-roll gaya editorial: serif miring hitam di label putih, sedikit miring
const EdHeading: React.FC<{ text: string }> = ({ text }) => (
  <span
    style={{
      display: "inline-block",
      fontFamily: FONT_SERIF,
      fontStyle: "normal",
      fontWeight: 800,
      fontSize: text.length > 26 ? 44 : 50,
      color: INK,
      background: "#fff",
      padding: "2px 22px 8px",
      boxShadow: "0 10px 24px rgba(0,0,0,0.35)",
      textShadow: "none",
      lineHeight: 1.15,
    }}
  >
    {text}
  </span>
);
