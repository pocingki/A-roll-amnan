import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Pill } from "../types";
import { C, FONT, SAFE, SHADOW, sec } from "../theme";

export const PILL_H = 96; // tinggi yang dipakai pill (grafik lain digeser sebanyak ini)

// Label rubrik gaya newsroom: pill merah + catatan putih kecil yang berganti. Dipasang di dalam <Sequence>.
export const PillBar: React.FC<{ pill: Pill }> = ({ pill }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = sec(pill.end - pill.start, fps);
  const enter = spring({ frame, fps, config: { damping: 15 } });
  const exit = interpolate(frame, [dur - 8, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t = pill.start + frame / fps;
  const note = (pill.notes ?? []).find((n) => t >= n.start && t < n.end);
  const nf = note ? frame - sec(note.start - pill.start, fps) : 0;
  const nIn = note ? interpolate(nf, [0, 8], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }) : 0;
  const nOut = note ? interpolate(frame, [sec(note.end - pill.start, fps) - 6, sec(note.end - pill.start, fps)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  const dot = 0.55 + 0.45 * Math.abs(Math.sin(frame / 9));

  return (
    <AbsoluteFill style={{ fontFamily: FONT, pointerEvents: "none", opacity: exit }}>
      <div
        style={{
          position: "absolute",
          top: SAFE.top + 6,
          left: SAFE.left,
          right: SAFE.right,
          display: "flex",
          alignItems: "center",
          gap: 22,
          transform: `translateX(${interpolate(enter, [0, 1], [-420, 0])}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            background: C.red,
            color: C.white,
            fontWeight: 800,
            fontSize: 40,
            letterSpacing: 2,
            padding: "12px 30px 12px 24px",
            borderRadius: 999,
            boxShadow: "0 6px 24px rgba(255,40,40,0.45)",
            whiteSpace: "nowrap",
          }}
        >
          <div style={{ width: 16, height: 16, borderRadius: 99, background: C.white, opacity: dot }} />
          {pill.text}
        </div>
        {note ? (
          <div
            style={{
              color: C.white,
              fontWeight: 700,
              fontSize: 30,
              lineHeight: 1.15,
              whiteSpace: "nowrap",
              textShadow: SHADOW,
              opacity: Math.min(nIn, nOut),
              transform: `translateX(${interpolate(nIn, [0, 1], [30, 0])}px)`,
            }}
          >
            {note.text}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
