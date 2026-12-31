import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Sticker as S } from "../types";
import { C, FONT_CAP, INK, SAFE } from "../theme";
import { Icon } from "./Icon";

// Stiker gaya editorial: bingkai putih tebal + bayangan, sedikit miring, muncul "pop" lalu bergoyang.
export const StickerBody: React.FC<{ icon?: string; src?: string; round?: boolean; size?: number; seed?: number; delay?: number; blur?: number }> = ({
  icon,
  src,
  round,
  size = 230,
  seed = 0,
  delay = 0,
  blur,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame: frame - delay, fps, config: { damping: 9, stiffness: 170 } });
  const rot = (seed % 2 ? 7 : -7) + Math.sin((frame + seed * 13) / 22) * 3;
  const bob = Math.sin((frame + seed * 7) / 18) * 6;
  const border = Math.max(8, size * 0.05);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: round ? "50%" : size * 0.18,
        background: "#fff",
        padding: border,
        boxSizing: "border-box",
        boxShadow: "0 14px 30px rgba(0,0,0,0.45)",
        transform: `translateY(${bob}px) rotate(${rot}deg) scale(${a})`,
        opacity: Math.min(1, a * 1.4),
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {src ? (
        <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: round ? "50%" : size * 0.13, filter: blur ? `blur(${blur}px)` : undefined }} />
      ) : (
        <Icon name={icon ?? "Star"} size={size * 0.56} color={INK} />
      )}
    </div>
  );
};

const POS: Record<string, React.CSSProperties> = {
  bl: { left: SAFE.left - 10, top: 1180 },
  br: { right: SAFE.right + 10, top: 1180 },
  tl: { left: SAFE.left, top: SAFE.top + 140 },
  tr: { right: SAFE.right, top: SAFE.top + 140 },
  ml: { left: SAFE.left - 10, top: 820 },
  mr: { right: SAFE.right + 10, top: 820 },
};

export const StickerLayer: React.FC<{ s: S; i: number }> = ({ s, i }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round((s.end - s.start) * fps);
  const out = interpolate(frame, [len - 6, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: out }}>
      <div style={{ position: "absolute", ...POS[s.pos ?? (i % 2 ? "br" : "bl")], display: "flex", flexDirection: "column", alignItems: "center" }}>
        <StickerBody icon={s.icon} src={s.src} round={s.round} size={s.size} seed={i} blur={s.blur} />
        {s.label ? (
          <div style={{ marginTop: -18, background: C.neon, color: C.onAccent, fontFamily: FONT_CAP, fontWeight: 800, fontSize: 30, padding: "6px 16px", borderRadius: 10, textTransform: "uppercase", transform: "rotate(-3deg)" }}>
            {s.label}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
