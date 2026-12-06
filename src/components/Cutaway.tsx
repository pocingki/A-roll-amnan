import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cutaway as CW, KineticLine, Transition } from "../types";
import { C, FONT, FONT_BLOCK, FONT_SCRIPT, SAFE, SHADOW, toneColor } from "../theme";
import { MotionBg } from "./Backgrounds";
import { Icon } from "./Icon";

const T_IN = 9; // frame transisi masuk
const T_OUT = 7; // frame transisi keluar

const lineColor = (c?: KineticLine["color"]) =>
  c === "neon" ? C.neon : c === "red" ? C.red : c === "amber" ? C.amber : C.white;

// ---------- media ----------
const Media: React.FC<{ cw: CW; fit: "cover" | "contain" }> = ({ cw, fit }) => {
  const { fps } = useVideoConfig();
  const style: React.CSSProperties = { width: "100%", height: "100%", objectFit: fit };
  if (cw.media === "video") {
    return (
      <Loop durationInFrames={Math.max(1, Math.floor((cw.dur ?? cw.end - cw.start) * fps))}>
        <OffthreadVideo src={staticFile(cw.src!)} muted style={style} />
      </Loop>
    );
  }
  return <Img src={staticFile(cw.src!)} style={style} />;
};

const Footage: React.FC<{ cw: CW }> = ({ cw }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = (cw.end - cw.start) * fps;
  const contain = cw.fit === "contain";
  const [fx, fy] = cw.focus ?? [0.5, 0.5];
  const zEnd = cw.zoom ?? (cw.focus ? 1.35 : 1.08);
  // push-in pelan ke titik fokus (mis. judul berita)
  const p = interpolate(frame, [6, len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ease = 1 - Math.pow(1 - p, 2);
  const z = 1 + (zEnd - 1) * ease;
  const box = contain
    ? { top: SAFE.top - 30, left: 40, right: 40, height: SAFE.bottom - 230 - (SAFE.top - 30) } // berhenti di atas subtitle
    : { top: 0, left: 0, right: 0, height: 1920 };
  const src = cw.source ? (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        top: SAFE.top - 60,
        padding: "6px 16px",
        borderRadius: 10,
        background: "rgba(0,0,0,0.6)",
        color: "rgba(255,255,255,0.85)",
        fontFamily: FONT,
        fontSize: 26,
        fontWeight: 700,
      }}
    >
      {cw.source}
    </div>
  ) : null;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {contain ? (
        <AbsoluteFill style={{ filter: "blur(40px) brightness(0.45)", transform: "scale(1.25)" }}>
          <Media cw={cw} fit="cover" />
        </AbsoluteFill>
      ) : null}
      {/* bingkai dipotong (overflow hidden): zoom tidak pernah keluar ke area subtitle */}
      <div
        style={{
          position: "absolute",
          ...box,
          overflow: "hidden",
          borderRadius: contain ? 28 : 0,
          boxShadow: contain ? "0 30px 60px rgba(0,0,0,0.7)" : undefined,
        }}
      >
        <div style={{ width: "100%", height: "100%", transform: `scale(${z})`, transformOrigin: `${fx * 100}% ${fy * 100}%` }}>
          <Media cw={cw} fit={contain ? "contain" : "cover"} />
        </div>
      </div>
      {!contain ? <AbsoluteFill style={{ background: `rgba(0,0,0,${cw.dim ?? 0.15})` }} /> : null}
      {/* gradasi bawah: subtitle terbaca */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 80%)" }} />
      {src}
    </AbsoluteFill>
  );
};

// ---------- latar untuk kinetic / object ----------
const DarkStage: React.FC<{ cw: CW; glow: string }> = ({ cw, glow }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#07090a" }}>
      {cw.src ? (
        <AbsoluteFill style={{ filter: "blur(30px) brightness(0.35) saturate(0.8)", transform: "scale(1.2)" }}>
          <Media cw={cw} fit="cover" />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill style={{ opacity: 0.55 }}>
          <MotionBg style="particles" />
        </AbsoluteFill>
      )}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% ${45 + Math.sin(frame / 30) * 3}%, ${glow} 0%, rgba(0,0,0,0) 55%)`,
          opacity: 0.55,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)" }} />
    </AbsoluteFill>
  );
};

// ---------- tipografi kinetik ----------
// lebar maks teks: muat di dalam bingkai siku + area aman TikTok (kanan ada tombol like/komen)
const TEXT_W = 620;
const fitSize = (text: string, base: number, perChar: number) => Math.min(base, Math.floor(TEXT_W / Math.max(1, text.length * perChar)));

const KLine: React.FC<{ l: KineticLine; appearF: number }> = ({ l, appearF }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame: frame - appearF, fps, config: { damping: 12, stiffness: 170 } });
  if (frame < appearF) return <div style={{ height: 0 }} />;
  const col = lineColor(l.color);
  const glow = `0 0 30px ${col}88, 0 0 60px ${col}44`;
  const st = l.style ?? "big";
  const common: React.CSSProperties = {
    opacity: a,
    filter: `blur(${interpolate(a, [0, 1], [12, 0])}px)`,
    whiteSpace: "nowrap",
    lineHeight: 0.98,
  };
  if (st === "script") {
    return (
      <div
        style={{
          ...common,
          fontFamily: FONT_SCRIPT,
          color: col,
          fontSize: fitSize(l.text, 120, 0.42),
          textShadow: glow,
          transform: `rotate(-6deg) scale(${interpolate(a, [0, 1], [1.4, 1])})`,
          margin: "-18px 0 -10px",
        }}
      >
        {l.text}
      </div>
    );
  }
  if (st === "block") {
    return (
      <div
        style={{
          ...common,
          fontFamily: FONT_BLOCK,
          color: col,
          textTransform: "uppercase",
          fontSize: fitSize(l.text, 190, 0.52),
          textShadow: glow,
          letterSpacing: 2,
          transform: `scale(${interpolate(a, [0, 1], [1.6, 1])})`,
        }}
      >
        {l.text}
      </div>
    );
  }
  const big = st === "big";
  return (
    <div
      style={{
        ...common,
        fontFamily: FONT,
        fontWeight: 800,
        color: col,
        fontSize: big ? fitSize(l.text, 130, 0.58) : fitSize(l.text, 58, 0.55),
        textShadow: big ? `${SHADOW}, ${glow}` : SHADOW,
        letterSpacing: big ? -2 : 0,
        transform: `translateY(${interpolate(a, [0, 1], [40, 0])}px)`,
      }}
    >
      {l.text}
    </div>
  );
};

const Corners: React.FC<{ color: string }> = ({ color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame: frame - 4, fps, config: { damping: 14 } });
  const s = interpolate(a, [0, 1], [1.25, 1]);
  const arm = 70;
  const b = `7px solid ${color}`;
  const corner = (pos: React.CSSProperties, bt: boolean, bl: boolean): React.CSSProperties => ({
    position: "absolute",
    width: arm,
    height: arm,
    ...pos,
    borderTop: bt ? b : undefined,
    borderBottom: bt ? undefined : b,
    borderLeft: bl ? b : undefined,
    borderRight: bl ? undefined : b,
    filter: `drop-shadow(0 0 14px ${color})`,
  });
  return (
    <div style={{ position: "absolute", inset: "-50px -60px", opacity: a, transform: `scale(${s})` }}>
      <div style={corner({ left: 0, top: 0 }, true, true)} />
      <div style={corner({ right: 0, top: 0 }, true, false)} />
      <div style={corner({ left: 0, bottom: 0 }, false, true)} />
      <div style={corner({ right: 0, bottom: 0 }, false, false)} />
    </div>
  );
};

const Kinetic: React.FC<{ cw: CW }> = ({ cw }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = cw.lines ?? [];
  const len = (cw.end - cw.start) * fps;
  const n = lines.length;
  const appear = lines.map((l, i) =>
    l.at !== undefined ? Math.max(0, Math.round((l.at - cw.start) * fps)) : Math.round(4 + (i * len * 0.6) / Math.max(1, n)),
  );
  const accent = lines.find((l) => l.color && l.color !== "white")?.color;
  const glow = accent === "red" ? "rgba(255,40,40,0.55)" : accent === "amber" ? "rgba(255,170,30,0.5)" : "rgba(160,230,20,0.45)";
  const drift = interpolate(frame, [0, len], [1, 1.07]);
  return (
    <AbsoluteFill>
      <DarkStage cw={cw} glow={glow} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${drift})` }}>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", maxWidth: 760, marginTop: -60, marginRight: SAFE.right - SAFE.left }}>
          {cw.frame ? <Corners color={C.white} /> : null}
          {lines.map((l, i) => (
            <KLine key={i} l={l} appearF={appear[i]} />
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- objek besar (ikon 3D berputar) ----------
const ObjectShot: React.FC<{ cw: CW }> = ({ cw }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const col = toneColor(cw.tone);
  const a = spring({ frame, fps, config: { damping: 11, stiffness: 120 } });
  const spin = interpolate(a, [0, 1], [-540, 0]);
  const float = Math.sin(frame / 14) * 14;
  const lab = spring({ frame: frame - 10, fps, config: { damping: 13 } });
  const glow = cw.tone === "red" ? "rgba(255,40,40,0.55)" : cw.tone === "amber" ? "rgba(255,170,30,0.5)" : "rgba(160,230,20,0.45)";
  return (
    <AbsoluteFill>
      <DarkStage cw={cw} glow={glow} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1200 }}>
        <div
          style={{
            transform: `translateY(${float - 80}px) rotateY(${spin}deg) scale(${interpolate(a, [0, 1], [0.3, 1])})`,
            filter: `drop-shadow(0 0 40px ${col}) drop-shadow(0 30px 30px rgba(0,0,0,0.7))`,
          }}
        >
          <Icon name={cw.icon ?? "Sparkles"} size={420} color={col} strokeWidth={1.6} />
        </div>
        {cw.label ? (
          <div
            style={{
              marginTop: 10,
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 64,
              color: C.white,
              textShadow: SHADOW,
              opacity: lab,
              transform: `translateY(${interpolate(lab, [0, 1], [30, -60])}px)`,
            }}
          >
            <span style={{ color: col }}>[</span> {cw.label} <span style={{ color: col }}>]</span>
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- transisi ----------
const transitionStyle = (tr: Transition, p: number, seed: string): { style: React.CSSProperties; flash: number } => {
  // p: 0 = belum tampil, 1 = tampil penuh
  switch (tr) {
    case "flash":
      return { style: { opacity: p > 0.15 ? 1 : 0, transform: `scale(${interpolate(p, [0, 1], [1.18, 1])})` }, flash: p < 1 ? Math.sin(p * Math.PI) : 0 };
    case "zoom":
      return { style: { opacity: Math.min(1, p * 2), transform: `scale(${interpolate(p, [0, 1], [1.7, 1])})`, filter: `blur(${(1 - p) * 22}px)` }, flash: 0 };
    case "whip": {
      return { style: { transform: `translateX(${(1 - p) * 1150}px) skewX(${(1 - p) * -12}deg)`, filter: `blur(${(1 - p) * 16}px)` }, flash: 0 };
    }
    case "glitch": {
      const on = p < 1;
      const j = on ? (random(`${seed}${Math.round(p * 20)}`) - 0.5) * 80 * (1 - p) : 0;
      return {
        style: {
          opacity: p > 0.1 ? 1 : 0,
          transform: `translateX(${j}px)`,
          filter: on ? `hue-rotate(${(1 - p) * 140}deg) contrast(${1 + (1 - p)})` : undefined,
          clipPath: on && random(`${seed}c${Math.round(p * 20)}`) > 0.5 ? `inset(${random(`${seed}y${Math.round(p * 20)}`) * 30}% 0 0 0)` : undefined,
        },
        flash: on ? 0.25 * (1 - p) : 0,
      };
    }
    default:
      return { style: {}, flash: 0 };
  }
};

// Teks besar di atas foto/footage (hook): bagian bawah layar, di atas zona caption TikTok.
const FootageText: React.FC<{ cw: CW }> = ({ cw }) => {
  const { fps } = useVideoConfig();
  const lines = cw.lines ?? [];
  const len = (cw.end - cw.start) * fps;
  const appear = lines.map((l, i) =>
    l.at !== undefined ? Math.max(0, Math.round((l.at - cw.start) * fps)) : Math.round((i * len * 0.5) / Math.max(1, lines.length)),
  );
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.85) 72%, rgba(0,0,0,0.6) 100%)" }} />
      <div
        style={{
          position: "absolute",
          left: SAFE.left,
          right: SAFE.right,
          bottom: 1920 - SAFE.bottom + 130,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {lines.map((l, i) => (
          <KLine key={i} l={l} appearF={appear[i]} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const CutawayScene: React.FC<{ cw: CW }> = ({ cw }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round((cw.end - cw.start) * fps);
  const pin = interpolate(frame, [0, T_IN], [0, 1], { extrapolateRight: "clamp" });
  const pout = interpolate(frame, [len - T_OUT, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const inTr = cw.in ?? "flash";
  const outTr = cw.out ?? "zoom";
  const a = transitionStyle(inTr, pin, `i${cw.start}`);
  const b = frame >= len - T_OUT ? transitionStyle(outTr, pout, `o${cw.start}`) : { style: {}, flash: 0 };
  const body =
    cw.kind === "kinetic" ? (
      <Kinetic cw={cw} />
    ) : cw.kind === "object" ? (
      <ObjectShot cw={cw} />
    ) : (
      <>
        <Footage cw={cw} />
        {cw.lines?.length ? <FootageText cw={cw} /> : null}
      </>
    );
  const flash = Math.max(a.flash, b.flash);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={b.style}>
        <AbsoluteFill style={a.style}>{body}</AbsoluteFill>
      </AbsoluteFill>
      {flash > 0.01 ? <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.7, mixBlendMode: "screen" }} /> : null}
    </AbsoluteFill>
  );
};
