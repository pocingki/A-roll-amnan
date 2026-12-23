import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Headline as H } from "../types";
import { C, FONT, SAFE, txt } from "../theme";
import { Icon } from "./Icon";

// Gaya "angka besar + judul neon + penanda 1—2—3" seperti video contoh.
// Dipasang di dalam <Sequence>, jadi frame 0 = awal headline.
export const Headline: React.FC<{ h: H }> = ({ h }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = Math.round((h.end - h.start) * fps);
  const sp = (delay: number, damping = 12) =>
    spring({ frame: frame - delay, fps, config: { damping, stiffness: 160 } });
  const exit = interpolate(frame, [dur - 8, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const num = sp(0, 10);
  const kicker = sp(5);
  const title = sp(9);
  const badge = sp(14, 9);

  return (
    <AbsoluteFill style={{ opacity: exit, fontFamily: FONT, pointerEvents: "none" }}>
      {/* gradasi gelap di atas supaya teks terbaca */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.85) 12%, rgba(0,0,0,0.55) 30%, rgba(0,0,0,0) 45%)" }} />

      {h.total && h.number ? <Dots total={h.total} active={h.number} frame={frame} fps={fps} /> : null}

      <div style={{ position: "absolute", top: h.total ? SAFE.top + 100 : SAFE.top + 10, left: SAFE.left + 10, right: SAFE.right, display: "flex", alignItems: "center", gap: 26 }}>
        {h.number !== undefined ? (
          <div
            style={{
              fontSize: 240,
              fontWeight: 800,
              lineHeight: 0.85,
              background: `linear-gradient(180deg, ${C.neon} 30%, ${C.neonDeep} 100%)`,
              WebkitBackgroundClip: "text",
              color: "transparent",
              filter: `drop-shadow(0 0 30px ${C.neonGlow})`,
              transform: `translateY(${interpolate(num, [0, 1], [-120, 0])}px) scale(${interpolate(num, [0, 1], [1.6, 1])})`,
              opacity: num,
            }}
          >
            {h.number}
          </div>
        ) : null}

        <div style={{ flex: 1, minWidth: 0 }}>
          {h.kicker ? (
            <div
              style={{
                color: C.white,
                fontSize: 40,
                fontWeight: 700,
                opacity: kicker,
                transform: `translateX(${interpolate(kicker, [0, 1], [40, 0])}px)`,
                marginBottom: 8,
              }}
            >
              {h.kicker}
            </div>
          ) : null}
          <div
            style={{
              color: txt(C.neon),
              fontSize: h.title.length > 30 ? 56 : h.title.length > 18 ? 64 : 76,
              fontWeight: 800,
              lineHeight: 1.05,
              textShadow: `0 3px 8px rgba(0,0,0,0.95), 0 0 26px ${C.neonGlow}`,
              clipPath: `inset(0 ${interpolate(title, [0, 1], [100, 0])}% 0 0)`,
            }}
          >
            {h.title}
          </div>
        </div>

        {h.icon ? (
          <div
            style={{
              transform: `scale(${badge}) rotate(${interpolate(badge, [0, 1], [-25, 0])}deg)`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
              background: C.neon,
              borderRadius: 40,
              padding: "22px 20px",
              boxShadow: `0 0 40px ${C.neonGlow}`,
            }}
          >
            {h.badge ? <div style={{ color: C.onAccent, fontSize: 26, fontWeight: 800 }}>{h.badge}</div> : null}
            <Icon name={h.icon} size={64} color="#111" />
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const Dots: React.FC<{ total: number; active: number; frame: number; fps: number }> = ({ total, active, frame, fps }) => {
  const glow = spring({ frame: frame - 3, fps, config: { damping: 10 } });
  return (
    <div style={{ position: "absolute", top: SAFE.top, left: SAFE.left, right: SAFE.right, display: "flex", justifyContent: "center", alignItems: "center" }}>
      {Array.from({ length: total }).map((_, i) => {
        const n = i + 1;
        const on = n === active;
        const done = n < active;
        return (
          <React.Fragment key={n}>
            {i > 0 ? <div style={{ width: 60, height: 4, background: done || on ? C.neon : "rgba(255,255,255,0.35)" }} /> : null}
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 36,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 38,
                fontWeight: 800,
                color: on ? "#111" : C.neon,
                background: on ? C.neon : "transparent",
                border: `4px solid ${on || done ? C.neon : "rgba(255,255,255,0.35)"}`,
                boxShadow: on ? `0 0 ${40 * glow}px ${C.neon}` : "none",
                transform: on ? `scale(${interpolate(glow, [0, 1], [0.6, 1])})` : "none",
              }}
            >
              {n}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
