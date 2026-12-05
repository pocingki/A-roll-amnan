import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { StepTracker as ST } from "../types";
import { C, FONT, SAFE } from "../theme";

const STEP_COLORS = ["#FF4D4D", "#FF8A2B", "#FFD02B", "#C8FF2E", "#3DFF8B", "#2BD9FF", "#A07BFF"];

// Panel langkah bertahap (gaya video contoh ke-2). Dipasang di dalam <Sequence>.
export const StepTracker: React.FC<{ st: ST; offset: number }> = ({ st, offset }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = offset + frame / fps;
  const dur = Math.round((st.end - st.start) * fps);
  const enter = spring({ frame, fps, config: { damping: 14 } });
  const exit = interpolate(frame, [dur - 8, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  let active = -1;
  st.marks.forEach((m, i) => {
    if (t >= m) active = i;
  });
  const activeStart = active >= 0 ? st.marks[active] : 0;
  const pulse = spring({ frame: Math.round((t - activeStart) * fps), fps, config: { damping: 9 } });
  const color = (i: number) => STEP_COLORS[i % STEP_COLORS.length];

  return (
    <AbsoluteFill style={{ fontFamily: FONT, opacity: exit, pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 40%)" }} />
      <div
        style={{
          position: "absolute",
          top: SAFE.top,
          left: SAFE.left,
          right: SAFE.right,
          display: "flex",
          gap: 30,
          transform: `translateY(${interpolate(enter, [0, 1], [-200, 0])}px)`,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          {st.title ? <div style={{ color: C.muted, fontSize: 36, fontWeight: 700, marginBottom: 14 }}>{st.title}</div> : null}
          {active >= 0 ? (
            <div style={{ transform: `scale(${interpolate(pulse, [0, 1], [0.9, 1])})`, transformOrigin: "left center", opacity: pulse }}>
              <div style={{ color: color(active), fontSize: 34, fontWeight: 800, letterSpacing: 2 }}>
                STEP {String(active + 1).padStart(2, "0")}
              </div>
              <div style={{ color: C.white, fontSize: 60, fontWeight: 800, lineHeight: 1.08, marginTop: 6 }}>{st.steps[active]}</div>
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column-reverse", gap: 12 }}>
          {st.steps.map((_, i) => {
            const on = i === active;
            const done = i < active;
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    background: done || on ? color(i) : "rgba(255,255,255,0.25)",
                    boxShadow: on ? `0 0 ${24 * pulse}px ${color(i)}` : "none",
                  }}
                />
                <div
                  style={{
                    padding: "8px 22px",
                    borderRadius: 30,
                    fontSize: 28,
                    fontWeight: 800,
                    color: on ? "#111" : C.white,
                    background: on ? color(i) : "rgba(255,255,255,0.08)",
                    border: `2px solid ${on ? color(i) : "rgba(255,255,255,0.3)"}`,
                    boxShadow: on ? `0 0 ${30 * pulse}px ${color(i)}` : "none",
                    transform: on ? `scale(${interpolate(pulse, [0, 1], [0.85, 1.06])})` : "none",
                  }}
                >
                  Step {String(i + 1).padStart(2, "0")}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
