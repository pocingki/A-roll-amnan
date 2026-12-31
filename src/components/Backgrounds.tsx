import React from "react";
import { AbsoluteFill, Img, Loop, OffthreadVideo, Sequence, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Background, MotionBgStyle } from "../types";
import { C, PAPER, INK } from "../theme";
import { PaperGrain } from "./PaperGrain";

const FADE = 8;

// Ruangan gelap + lampu gantung + kertas melayang (seperti pembuka di editan referensi).
const Spotlight: React.FC = () => {
  const frame = useCurrentFrame();
  const swing = Math.sin(frame / 45) * 1.6;
  const flicker = 0.92 + 0.08 * Math.sin(frame / 7) * Math.sin(frame / 13);
  const papers = Array.from({ length: 12 }).map((_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side < 0 ? -60 + random(`px${i}`) * 230 : 880 + random(`px${i}`) * 230;
    const y = 80 + (i / 12) * 1750 + Math.sin(frame / (50 + i * 7) + i) * 30;
    const rot = random(`r${i}`) * 50 - 25 + Math.sin(frame / (70 + i * 5) + i) * 8;
    const scale = 0.7 + random(`s${i}`) * 0.6;
    return { x, y, rot, scale, blur: random(`b${i}`) * 2.5 };
  });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 16%, #24474d 0%, #11262b 38%, #060c0e 78%)" }}>
      {papers.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: p.x,
            top: p.y,
            width: 190,
            height: 250,
            transform: `rotate(${p.rot}deg) scale(${p.scale})`,
            background:
              "repeating-linear-gradient(180deg, rgba(200,225,230,0.10) 0 4px, rgba(0,0,0,0) 4px 22px), linear-gradient(160deg, rgba(160,190,195,0.16), rgba(90,120,125,0.10))",
            border: "1px solid rgba(190,220,225,0.15)",
            filter: `blur(${p.blur}px)`,
            boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
          }}
        />
      ))}
      <AbsoluteFill style={{ transform: `rotate(${swing}deg)`, transformOrigin: "540px 0px" }}>
        {/* cahaya kerucut */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            clipPath: "polygon(445px 205px, 635px 205px, 1040px 1500px, 40px 1500px)",
            background: "linear-gradient(180deg, rgba(190,240,245,0.20) 0%, rgba(190,240,245,0.06) 45%, rgba(190,240,245,0) 100%)",
            opacity: flicker,
            filter: "blur(18px)",
          }}
        />
        <div style={{ position: "absolute", left: 537, top: 0, width: 6, height: 130, background: "#0b1416" }} />
        <svg width={300} height={110} style={{ position: "absolute", left: 390, top: 120 }}>
          <defs>
            <linearGradient id="shade" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#2b3b3e" />
              <stop offset="1" stopColor="#0d1517" />
            </linearGradient>
          </defs>
          <path d="M120 0 L180 0 L290 80 L10 80 Z" fill="url(#shade)" />
        </svg>
        <div
          style={{
            position: "absolute",
            left: 480,
            top: 188,
            width: 120,
            height: 30,
            borderRadius: "50%",
            background: "#eaffff",
            opacity: flicker,
            boxShadow: "0 0 50px 20px rgba(200,250,255,0.7), 0 0 160px 60px rgba(150,230,240,0.35)",
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Neon: React.FC = () => {
  const frame = useCurrentFrame();
  const shift = (frame * 0.4) % 90;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 15% 90%, rgba(${C.deepRgb},0.5) 0%, rgba(${C.deepRgb},0.12) 35%, rgba(5,7,6,0) 65%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at 90% 10%, rgba(${C.deepRgb},0.25) 0%, rgba(5,7,6,0) 45%)` }} />
      <AbsoluteFill
        style={{
          backgroundImage: "linear-gradient(rgba(255,255,255,0.04) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.04) 2px, transparent 2px)",
          backgroundSize: "90px 90px",
          backgroundPosition: `0 ${-shift}px`,
        }}
      />
    </AbsoluteFill>
  );
};

const Particles: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 30%, ${C.bgTint} 0%, #050706 70%)` }}>
      {Array.from({ length: 45 }).map((_, i) => {
        const size = 6 + random(`ps${i}`) * 26;
        const speed = 0.6 + random(`pv${i}`) * 1.6;
        const y = (((random(`py${i}`) * 2100 - frame * speed) % 2100) + 2100) % 2100 - 100;
        const x = random(`pxx${i}`) * 1080 + Math.sin(frame / 40 + i) * 20;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: size,
              background: C.neon,
              opacity: 0.15 + random(`po${i}`) * 0.45,
              filter: `blur(${size > 20 ? 6 : 1}px)`,
              boxShadow: `0 0 ${size}px ${C.neon}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// kertas abu-abu gaya editorial: butiran halus + bayangan tepi + kertas sobek warna aksen samar di sudut
const Paper: React.FC = () => {
  const frame = useCurrentFrame();
  const d = Math.sin(frame / 90) * 6;
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <PaperGrain />
      <div style={{ position: "absolute", left: -120 + d, top: 380, width: 360, height: 90, background: C.neon, opacity: 0.85, transform: "rotate(-14deg)" }} />
      <div style={{ position: "absolute", right: -140 - d, top: 1240, width: 420, height: 100, background: INK, opacity: 0.85, transform: "rotate(10deg)" }} />
    </AbsoluteFill>
  );
};

export const MotionBg: React.FC<{ style: MotionBgStyle }> = ({ style }) =>
  style === "neon" ? <Neon /> : style === "particles" ? <Particles /> : style === "paper" ? <Paper /> : <Spotlight />;

type Area = { top: number; bottom: number; left: number; right: number };

const MediaEl: React.FC<{ bg: Background; fit: "cover" | "contain" }> = ({ bg, fit }) => {
  const { fps } = useVideoConfig();
  if (bg.kind === "video") {
    const clip = Math.max(1, Math.floor((bg.dur ?? bg.end - bg.start) * fps));
    return (
      <Loop durationInFrames={clip}>
        <OffthreadVideo src={staticFile(bg.src!)} muted style={{ width: "100%", height: "100%", objectFit: fit }} />
      </Loop>
    );
  }
  return <Img src={staticFile(bg.src!)} style={{ width: "100%", height: "100%", objectFit: fit }} />;
};

// Tampil utuh (screenshot berita, foto tokoh) di area atas, dengan versi buram sebagai latar.
const ContainBg: React.FC<{ bg: Background; area: Area }> = ({ bg, area }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = (bg.end - bg.start) * fps;
  const z = interpolate(frame, [0, len], [1, 1.05]);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ filter: "blur(40px) brightness(0.55)", transform: "scale(1.2)" }}>
        <MediaEl bg={bg} fit="cover" />
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: area.top,
          left: area.left,
          right: area.right,
          height: area.bottom - area.top,
          transform: `scale(${z})`,
          filter: "drop-shadow(0 25px 40px rgba(0,0,0,0.6))",
        }}
      >
        <MediaEl bg={bg} fit="contain" />
      </div>
    </AbsoluteFill>
  );
};

const MediaBg: React.FC<{ bg: Background }> = ({ bg }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = (bg.end - bg.start) * fps;
  if (bg.kind === "video" && bg.src) {
    const clip = Math.max(1, Math.floor((bg.dur ?? bg.end - bg.start) * fps));
    return (
      <Loop durationInFrames={clip}>
        <OffthreadVideo src={staticFile(bg.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </Loop>
    );
  }
  // foto: efek Ken Burns (zoom & geser pelan)
  const z = interpolate(frame, [0, len], [1.04, 1.16]);
  const dx = interpolate(frame, [0, len], [-20, 20]);
  return (
    <AbsoluteFill style={{ transform: `scale(${z}) translateX(${dx}px)` }}>
      <Img src={staticFile(bg.src!)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </AbsoluteFill>
  );
};

const Segment: React.FC<{ bg: Background; area: Area }> = ({ bg, area }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, FADE], [0, 1], { extrapolateRight: "clamp" });
  const contain = bg.src && bg.fit === "contain";
  return (
    <AbsoluteFill style={{ opacity: fade, overflow: "hidden" }}>
      {!bg.src ? <MotionBg style={bg.motion ?? "spotlight"} /> : contain ? <ContainBg bg={bg} area={area} /> : <MediaBg bg={bg} />}
      {bg.src && !contain ? <AbsoluteFill style={{ background: `rgba(0,0,0,${bg.dim ?? 0.3})` }} /> : null}
    </AbsoluteFill>
  );
};

type Span = { start: number; end: number };
const RAMP = 0.3; // detik transisi buram/gelap

// 0..1: seberapa "sibuk" layar (ada headline/B-roll) di detik t, dengan transisi halus
const busyAt = (t: number, spans: Span[]) => {
  let v = 0;
  for (const s of spans) {
    const a = interpolate(t, [s.start - RAMP, s.start, s.end, s.end + RAMP], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    v = Math.max(v, a);
  }
  return v;
};

export const Backgrounds: React.FC<{ items: Background[]; fallback: MotionBgStyle; area: Area; busy: Span[] }> = ({ items, fallback, area, busy }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // Saat grafik tampil: latar foto/video diburamkan & digelapkan supaya grafik kontras
  // (latar motion cukup digelapkan sedikit). Screenshot "contain" tidak diburamkan.
  const cur = items.find((b) => t >= b.start && t < b.end);
  const media = !!cur?.src && cur.fit !== "contain";
  const k = busyAt(t, busy);
  const blur = media ? 14 * k : 0;
  const bright = 1 - (media ? 0.4 : 0.25) * k;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ filter: k > 0.01 ? `blur(${blur}px) brightness(${bright}) saturate(${1 - 0.3 * k})` : undefined, transform: blur ? "scale(1.04)" : undefined }}>
      <MotionBg style={fallback} />
      {items.map((bg, i) => (
        // +FADE frame: latar lama tetap ada sampai latar baru selesai muncul (tanpa kedip)
        <Sequence key={i} from={Math.round(bg.start * fps)} durationInFrames={Math.max(1, Math.round((bg.end - bg.start) * fps) + FADE)}>
          <Segment bg={bg} area={area} />
        </Sequence>
      ))}
      </AbsoluteFill>
      {/* gradasi atas & bawah: teks atas dan subtitle tetap terbaca */}
      <AbsoluteFill
        style={{
          background: "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.5) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
