import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cta as CtaT } from "../types";
import { C, FONT, SAFE, txt } from "../theme";
import { Icon } from "./Icon";

// Ajakan aksi di sisi kiri (mis. "Simpan video ini"). Dipasang di dalam <Sequence>.
export const Cta: React.FC<{ cta: CtaT }> = ({ cta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = Math.round((cta.end - cta.start) * fps);
  const enter = spring({ frame, fps, config: { damping: 12 } });
  const exit = interpolate(frame, [dur - 8, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const wiggle = Math.sin(frame / 4) * interpolate(frame, [8, 30], [8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ fontFamily: FONT, opacity: exit, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: (1080 - SAFE.right + SAFE.left) / 2,
          top: SAFE.top + 10,
          display: "flex",
          alignItems: "center",
          gap: 22,
          padding: "22px 34px 22px 26px",
          border: `4px solid ${C.neon}`,
          background: "rgba(0,0,0,0.65)",
          borderRadius: 999,
          whiteSpace: "nowrap",
          boxShadow: `0 0 40px ${C.neonGlow}`,
          transform: `translateX(-50%) translateY(${interpolate(enter, [0, 1], [-260, 0])}px)`,
        }}
      >
        <div style={{ transform: `rotate(${wiggle}deg)` }}>
          <Icon name={cta.icon ?? "Bookmark"} size={64} color={C.neon} />
        </div>
        <div>
          <div style={{ color: txt(C.neon), fontSize: 50, fontWeight: 800 }}>{cta.text}</div>
          {cta.sub ? <div style={{ color: C.muted, fontSize: 30, fontWeight: 700 }}>{cta.sub}</div> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, width } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: 10,
          width: (frame / durationInFrames) * width,
          background: C.neon,
          boxShadow: `0 0 20px ${C.neon}`,
        }}
      />
    </AbsoluteFill>
  );
};
