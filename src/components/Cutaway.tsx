import React from "react";
import { AbsoluteFill, Easing, Img, Loop, OffthreadVideo, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Cutaway as CW, KineticLine, Transition } from "../types";
import { C, FONT, FONT_BLOCK, FONT_CAP, FONT_SCRIPT, FONT_SERIF, INK, PAPER, SAFE, SHADOW, ST, toneColor, txt } from "../theme";
import { MotionBg } from "./Backgrounds";
import { PaperGrain } from "./PaperGrain";
import { Icon } from "./Icon";
import { AnimBody, animHeight } from "../broll/anim";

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
    ? { top: 960 - 360, left: 40, right: 40, height: 720 } // berpusat di tengah layar
    : { top: 0, left: 0, right: 0, height: 1920 };
  const src = cw.source ? (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        top: contain ? 960 - 360 - 52 : SAFE.bottom - 222, // kredit di atas gambar (bawah gambar = subtitle)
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
  if (contain && ST.editorial) {
    // gaya editorial: polaroid miring (bingkai putih + selotip warna aksen) di atas kertas abu-abu
    const pad = 18;
    const inW = 1080 - box.left - box.right - pad * 2;
    const inH = box.height - pad * 2;
    return (
      <AbsoluteFill style={{ background: PAPER }}>
        <PaperGrain />
        <div style={{ position: "absolute", ...box, transform: `scale(${interpolate(frame, [0, 10], [1.04, 1], { extrapolateRight: "clamp" })})` }}>
          <div style={{ position: "absolute", left: -34, top: box.height * 0.18, width: 120, height: box.height * 0.7, background: C.neon, transform: "rotate(4deg)" }} />
          <div style={{ position: "absolute", right: -30, top: -30, width: 170, height: 70, background: C.neon, transform: "rotate(18deg)", opacity: 0.95 }} />
          <div style={{ position: "absolute", inset: 0, background: "#fff", padding: pad, boxSizing: "border-box", boxShadow: "0 30px 60px rgba(0,0,0,0.35)" }}>
            <div style={{ position: "relative", width: inW, height: inH, overflow: "hidden", background: cw.page === "dark" ? "#111" : "#fff" }}>
              <div style={{ position: "relative", width: "100%", height: "100%", transform: `scale(${z})`, transformOrigin: `${fx * 100}% ${fy * 100}%` }}>
                <Media cw={cw} fit="contain" />
                <Marks cw={cw} boxW={inW} boxH={inH} contain />
              </div>
            </div>
          </div>
        </div>
        {cw.source ? (
          <div style={{ position: "absolute", left: SAFE.left, top: box.top - 74, padding: "6px 16px", borderRadius: 8, background: INK, color: "#fff", fontFamily: FONT_CAP, fontSize: 24, fontWeight: 700 }}>
            {cw.source}
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }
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
        <div style={{ position: "relative", width: "100%", height: "100%", transform: `scale(${z})`, transformOrigin: `${fx * 100}% ${fy * 100}%` }}>
          <Media cw={cw} fit={contain ? "contain" : "cover"} />
          <Marks cw={cw} boxW={1080 - box.left - box.right} boxH={box.height} contain={contain} />
        </div>
      </div>
      {!contain ? <AbsoluteFill style={{ background: `rgba(0,0,0,${cw.dim ?? 0.15})` }} /> : null}
      {/* gradasi bawah: subtitle terbaca */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 80%)" }} />
      {src}
    </AbsoluteFill>
  );
};

// ---------- stabilo: sapuan highlighter di kalimat berita yang relevan ----------
const Marks: React.FC<{ cw: CW; boxW: number; boxH: number; contain: boolean }> = ({ cw, boxW, boxH, contain }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!cw.marks?.length || !cw.mw || !cw.mh) return null;
  // posisi gambar di dalam kotak (object-fit contain / cover, berpusat)
  const sc = contain ? Math.min(boxW / cw.mw, boxH / cw.mh) : Math.max(boxW / cw.mw, boxH / cw.mh);
  const iw = cw.mw * sc;
  const ih = cw.mh * sc;
  const ox = (boxW - iw) / 2;
  const oy = (boxH - ih) / 2;
  return (
    <>
      {cw.marks.map((m, i) => {
        const startF = m.at !== undefined ? Math.round((m.at - cw.start) * fps) : Math.round(0.6 * fps + i * 0.35 * fps);
        const p = interpolate(frame, [startF, startF + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
        if (p <= 0) return null;
        const [x, y, w, h] = m.box;
        const pad = h * ih * 0.12;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: ox + x * iw - pad,
              top: oy + y * ih - pad * 0.5,
              width: (w * iw + pad * 2) * p,
              height: h * ih + pad,
              background: C.neon,
              opacity: cw.page === "dark" ? 0.9 : 0.55,
              mixBlendMode: cw.page === "dark" ? "screen" : "multiply",
              borderRadius: 4,
              transform: "skewX(-6deg)",
            }}
          />
        );
      })}
    </>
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
          fontStyle: "normal",
          fontWeight: ST.editorial ? 800 : undefined,
          color: txt(col),
          fontSize: ST.editorial ? fitSize(l.text, 96, 0.52) : fitSize(l.text, 120, 0.42),
          textShadow: glow,
          transform: `scale(${interpolate(a, [0, 1], [1.4, 1])})`,
          margin: ST.editorial ? "2px 0" : "-18px 0 -10px",
        }}
      >
        {l.text}
      </div>
    );
  }
  if (st === "highlight") {
    const hcol = l.color && l.color !== "white" ? col : C.neon; // blok default = warna aksen
    // teks gelap di atas blok warna (seperti stabilo); blok tersapu dari kiri
    const wipe = interpolate(frame - appearF, [0, 7], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
    return (
      <div
        style={{
          ...common,
          filter: undefined,
          opacity: 1,
          position: "relative",
          margin: "10px 0 6px",
          padding: "6px 26px 12px",
          fontFamily: ST.editorial ? FONT_SERIF : FONT,
          fontWeight: ST.editorial ? 900 : 800,
          fontSize: ST.editorial ? fitSize(l.text, 96, 0.66) : fitSize(l.text, 104, 0.62),
          letterSpacing: ST.editorial ? 0 : -1,
          textTransform: ST.editorial ? "uppercase" : undefined,
          color: C.onAccent,
          transform: `scale(${interpolate(a, [0, 1], [1.15, 1])})`,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: hcol,
            borderRadius: 10,
            boxShadow: `0 0 40px ${hcol}66`,
            clipPath: `inset(0 ${100 - wipe}% 0 0)`,
          }}
        />
        <span style={{ position: "relative", opacity: interpolate(wipe, [40, 100], [0, 1], { extrapolateLeft: "clamp" }) }}>{l.text}</span>
      </div>
    );
  }
  if (st === "block") {
    return (
      <div
        style={{
          ...common,
          fontFamily: FONT_BLOCK,
          color: txt(col),
          textTransform: "uppercase",
          fontSize: ST.editorial ? fitSize(l.text, 170, 0.74) : fitSize(l.text, 190, 0.52),
          fontWeight: ST.editorial ? 900 : undefined,
          textShadow: glow,
          letterSpacing: ST.editorial ? 0 : 2,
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
        fontFamily: ST.editorial ? FONT_SERIF : FONT,
        fontWeight: ST.editorial ? (big ? 900 : 700) : 800,
        fontStyle: "normal",
        color: txt(col),
        fontSize: big ? (ST.editorial ? fitSize(l.text, 120, 0.62) : fitSize(l.text, 130, 0.58)) : fitSize(l.text, 58, 0.55),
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
  const glow = accent === "red" ? "rgba(255,40,40,0.55)" : accent === "amber" ? "rgba(255,170,30,0.5)" : C.glowSoft;
  const drift = interpolate(frame, [0, len], [1, 1.07]);
  return (
    <AbsoluteFill>
      <DarkStage cw={cw} glow={glow} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${drift})` }}>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", maxWidth: 760 }}>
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
  const glow = cw.tone === "red" ? "rgba(255,40,40,0.55)" : cw.tone === "amber" ? "rgba(255,170,30,0.5)" : C.glowSoft;
  return (
    <AbsoluteFill>
      <DarkStage cw={cw} glow={glow} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1200 }}>
        <div
          style={{
            transform: `translateY(${float}px) rotateY(${spin}deg) scale(${interpolate(a, [0, 1], [0.3, 1])})`,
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
              transform: `translateY(${interpolate(lab, [0, 1], [30, 0])}px)`,
            }}
          >
            <span style={{ color: col }}>[</span> {cw.label} <span style={{ color: col }}>]</span>
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- logo berganti satu per satu (mis. logo partai) ----------
const Logos: React.FC<{ cw: CW }> = ({ cw }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const srcs = cw.logoSrcs ?? [];
  const n = srcs.length;
  const len = (cw.end - cw.start) * fps;
  const at = srcs.map((_, i) =>
    cw.times?.[i] !== undefined ? Math.max(0, Math.round((cw.times[i] - cw.start) * fps)) : Math.round(9 + (i * (len - 15)) / Math.max(1, n)),
  );
  let cur = 0;
  for (let i = 0; i < n; i++) if (frame >= at[i]) cur = i;
  const since = frame - at[cur];
  const lines = cw.lines ?? [];
  const lineAt = lines.map((l, i) => (l.at !== undefined ? Math.max(0, Math.round((l.at - cw.start) * fps)) : 4 + i * 8));
  const card = spring({ frame: frame - 2, fps, config: { damping: 13, stiffness: 140 } });
  const bump = 1 + 0.06 * Math.exp(-since / 3) * (cur > 0 ? 1 : 0);
  const CARD = 500;
  return (
    <AbsoluteFill>
      <DarkStage cw={cw} glow="rgba(220,30,40,0.55)" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46, marginTop: -40 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", maxWidth: 760, height: 250, justifyContent: "flex-end" }}>
            {lines.map((l, i) => (
              <KLine key={i} l={l} appearF={lineAt[i]} />
            ))}
          </div>
          <div
            style={{
              width: CARD,
              height: CARD,
              borderRadius: 48,
              background: "#ffffff",
              boxShadow: `0 0 0 10px ${C.neon}, 0 30px 80px rgba(0,0,0,0.7), 0 0 120px rgba(220,30,40,0.45)`,
              position: "relative",
              overflow: "hidden",
              transform: `scale(${interpolate(card, [0, 1], [0.4, 1]) * bump}) rotate(${interpolate(card, [0, 1], [-8, 0])}deg)`,
              opacity: Math.min(1, card * 1.5),
            }}
          >
            {srcs.map((src, i) => {
              if (i !== cur && i !== cur - 1) return null;
              const t = frame - at[i];
              if (t < 0) return null;
              // logo lama keluar ke atas saat logo baru masuk dari bawah
              const out = i === cur - 1 ? interpolate(since, [0, 5], [0, 1], { extrapolateRight: "clamp" }) : 0;
              if (out >= 1) return null;
              const pop = spring({ frame: t, fps, config: { damping: 12, stiffness: 200 } });
              const y = i === cur ? interpolate(pop, [0, 1], [CARD * 0.7, 0]) : interpolate(out, [0, 1], [0, -CARD * 0.7]);
              return (
                <Img
                  key={i}
                  src={staticFile(src)}
                  style={{
                    position: "absolute",
                    left: 55,
                    top: 55,
                    width: CARD - 110,
                    height: CARD - 110,
                    objectFit: "contain",
                    transform: `translateY(${y}px) scale(${i === cur ? interpolate(pop, [0, 1], [0.7, 1]) : 1})`,
                    opacity: i === cur ? Math.min(1, pop * 1.6) : 1 - out,
                  }}
                />
              );
            })}
          </div>
          <div style={{ display: "flex", gap: 14, alignItems: "center", height: 60 }}>
            {cw.names?.[cur] ? (
              <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 44, color: C.white, textShadow: SHADOW }}>{cw.names[cur]}</div>
            ) : (
              srcs.map((_, i) => (
                <div
                  key={i}
                  style={{
                    width: i === cur ? 38 : 14,
                    height: 14,
                    borderRadius: 7,
                    background: i <= cur ? C.neon : "rgba(255,255,255,0.28)",
                  }}
                />
              ))
            )}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- animasi ilustrasi layar penuh ----------
const AnimShot: React.FC<{ cw: CW }> = ({ cw }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = cw.lines ?? [];
  const lineAt = lines.map((l, i) => (l.at !== undefined ? Math.max(0, Math.round((l.at - cw.start) * fps)) : 4 + i * 8));
  const p = { scene: cw.scene!, start: cw.start, end: cw.end, beats: cw.beats, tags: cw.tags, texts: cw.texts, count: cw.count };
  const h = animHeight(p);
  const sc = Math.min((1080 - SAFE.left - SAFE.right) / 960, (lines.length ? 820 : 960) / h);
  const drift = interpolate(frame, [0, (cw.end - cw.start) * fps], [1, 1.04]);
  return (
    <AbsoluteFill>
      <DarkStage cw={cw} glow="rgba(220,30,40,0.45)" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: lines.length ? 330 : h > 1000 ? 330 : 420, transform: `scale(${drift})` }}>
        {lines.length ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", maxWidth: 760, height: 190, justifyContent: "flex-end", marginBottom: 20 }}>
            {lines.map((l, i) => (
              <KLine key={i} l={l} appearF={lineAt[i]} />
            ))}
          </div>
        ) : null}
        <div style={{ width: 960 * sc, height: h * sc, position: "relative" }}>
          <div style={{ position: "absolute", left: 0, top: 0, transform: `scale(${sc})`, transformOrigin: "top left" }}>
            <AnimBody p={p} />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- transisi ----------
const transitionStyle = (tr: Transition, p: number, seed: string, out = false): { style: React.CSSProperties; flash: number; bar?: number } => {
  // p: 0 = belum tampil, 1 = tampil penuh
  switch (tr) {
    case "bar": {
      // garis warna aksen vertikal menyapu kiri → kanan; isi terbuka (masuk) / tertutup (keluar) di belakangnya
      const e = Easing.inOut(Easing.cubic)(p);
      if (p >= 1) return { style: {}, flash: 0 };
      return out
        ? { style: { clipPath: `inset(0 0 0 ${(1 - e) * 100}%)` }, flash: 0, bar: 1 - e }
        : { style: { clipPath: `inset(0 ${(1 - e) * 100}% 0 0)` }, flash: 0, bar: e };
    }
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
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.35) 60%, rgba(0,0,0,0.2) 100%)" }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        {lines.map((l, i) => (
          <KLine key={i} l={l} appearF={appear[i]} />
        ))}
      </div>
    </AbsoluteFill>
  );
};


// ---------- kutipan: foto tokoh + isi omongan di sampingnya ----------
// Foto di satu sisi (default kanan, di bawah tombol TikTok tidak masalah), teks di sisi lain.
// Blok teks berpusat vertikal di tengah layar (y=960).
const Q_TOP = 380;
const Q_BOTTOM = 1500;
const Q_TEXT_W = 390;
const quoteSize = (chars: number) => {
  for (const s of [72, 66, 60, 56, 52, 48, 44, 40]) {
    const perLine = Math.floor(Q_TEXT_W / (s * 0.62));
    const lines = Math.ceil(chars / Math.max(1, perLine)) + 1;
    if (lines * s * 1.22 <= 560) return s;
  }
  return 40;
};
const Quote: React.FC<{ cw: CW }> = ({ cw }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = (cw.end - cw.start) * fps;
  const right = (cw.side ?? "left") === "right";
  const sp = (d: number, damping = 16) => spring({ frame: frame - d, fps, config: { damping, mass: 0.7 } });
  const photoIn = sp(0, 18);
  const bar = interpolate(frame, [4, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const mark = sp(6, 12);
  const nameIn = interpolate(frame, [10, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const push = interpolate(frame, [0, len], [1.04, 1.12]);
  // kata muncul berurutan, selesai di ~55% durasi
  // *kata* atau *beberapa kata* = highlight
  let inHl = false;
  const tokens = (cw.quote ?? "").split(/\s+/).filter(Boolean).map((w) => {
    const opens = w.startsWith("*");
    if (opens) inHl = true;
    const hl = inHl;
    if (w.replace(/[.,!?;:]+$/, "").endsWith("*")) inHl = false;
    return { hl, w: w.replace(/\*/g, "") };
  });
  const chars = tokens.reduce((a, t) => a + t.w.length + 1, 0);
  const size = quoteSize(chars);
  const t0 = 9;
  const t1 = Math.max(t0 + 6, len * 0.55);
  const photoW = 540;
  const textLeft = right ? SAFE.left : 1080 - SAFE.right - Q_TEXT_W;
  return (
    <AbsoluteFill style={{ background: ST.editorial ? PAPER : "#07090a" }}>
      {ST.editorial ? (
        <PaperGrain />
      ) : (
        <AbsoluteFill style={{ filter: "blur(36px) brightness(0.3) saturate(0.7)", transform: "scale(1.25)" }}>
          <Img src={staticFile(cw.src!)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at ${right ? 25 : 75}% 50%, ${C.glowSoft} 0%, rgba(0,0,0,0) 60%)`, opacity: 0.5 }} />
      {cw.cutoutSrc && cw.cw && cw.ch ? (
        (() => {
          // foto tanpa latar: panel merah di belakang, badan berdiri di atasnya
          // tokoh tampil UTUH di dalam kolom foto (tidak terpotong tepi layar, tidak menutup teks)
          const sc = Math.min((photoW - 30) / cw.cw, 1100 / cw.ch);
          const w = cw.cw * sc;
          const h = cw.ch * sc;
          const cx0 = right ? 1080 - photoW / 2 : photoW / 2;
          const left = cx0 - w / 2;
          const bottomY = Math.min(Q_BOTTOM, 960 + h / 2 + 30); // sejajar tengah layar, seperti kutipannya
          const panelTop = Math.max(Q_TOP, bottomY - h - 60);
          return (
            <>
              <div
                style={{
                  position: "absolute",
                  top: panelTop,
                  height: bottomY - panelTop,
                  width: Math.min(photoW - 40, w + 60),
                  [right ? "right" : "left"]: (photoW - Math.min(photoW - 40, w + 60)) / 2,
                  borderRadius: 36,
                  background: `linear-gradient(160deg, ${C.neon} 0%, ${C.neonDeep} 100%)`,
                  boxShadow: `0 0 80px ${C.neonGlow}`,
                  opacity: photoIn,
                  transform: `translateY(${interpolate(photoIn, [0, 1], [120, 0])}px)`,
                }}
              />
              <Img
                src={staticFile(cw.cutoutSrc)}
                style={{
                  position: "absolute",
                  left,
                  top: bottomY - h,
                  width: w,
                  height: h,
                  opacity: photoIn,
                  transformOrigin: "50% 100%",
                  transform: `translateX(${interpolate(photoIn, [0, 1], [right ? 120 : -120, 0])}px) scale(${1 + (push - 1.04) * 0.5})`,
                  filter: "drop-shadow(0 20px 40px rgba(0,0,0,0.6))",
                  WebkitMaskImage: "linear-gradient(0deg, transparent 0%, #000 10%)",
                  maskImage: "linear-gradient(0deg, transparent 0%, #000 10%)",
                }}
              />
            </>
          );
        })()
      ) : (
        <>
      <div
        style={{
          position: "absolute",
          top: Q_TOP,
          height: Q_BOTTOM - Q_TOP,
          width: photoW,
          [right ? "right" : "left"]: 0,
          overflow: "hidden",
          opacity: photoIn,
          transform: `translateX(${interpolate(photoIn, [0, 1], [right ? 140 : -140, 0])}px)`,
          borderRadius: right ? "36px 0 0 36px" : "0 36px 36px 0",
          boxShadow: "0 30px 70px rgba(0,0,0,0.7)",
        }}
      >
        <Img
          src={staticFile(cw.src!)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: cw.focus ? `${cw.focus[0] * 100}% ${cw.focus[1] * 100}%` : "50% 25%",
            transform: `scale(${push})`,
            transformOrigin: cw.focus ? `${cw.focus[0] * 100}% ${cw.focus[1] * 100}%` : "50% 30%",
          }}
        />
        <AbsoluteFill
          style={{ background: `linear-gradient(${right ? 90 : 270}deg, rgba(7,9,10,0.85) 0%, rgba(7,9,10,0) 35%), linear-gradient(0deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 30%)` }}
        />
      </div>
        </>
      )}
      {/* garis aksen di tepi dalam foto */}
      {cw.cutoutSrc ? null : <div
        style={{
          position: "absolute",
          [right ? "right" : "left"]: photoW - 4,
          top: 960 - ((Q_BOTTOM - Q_TOP) / 2) * bar,
          height: (Q_BOTTOM - Q_TOP) * bar,
          width: 10,
          borderRadius: 5,
          background: C.neon,
          boxShadow: `0 0 24px ${C.neonGlow}`,
        }}
      />}
      {/* kutipan */}
      <div
        style={{
          position: "absolute",
          left: textLeft,
          width: Q_TEXT_W,
          top: 0,
          bottom: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          fontFamily: FONT,
        }}
      >
        <div
          style={{
            fontFamily: FONT_BLOCK,
            fontSize: 210,
            lineHeight: 0.8,
            height: 120,
            color: C.neon,
            textShadow: `0 0 30px ${C.neonGlow}`,
            transform: `scale(${mark}) rotate(${interpolate(mark, [0, 1], [-20, 0])}deg)`,
            opacity: mark,
          }}
        >
          “
        </div>
        <div style={{ fontSize: size * (ST.editorial ? 0.95 : 1), fontWeight: ST.editorial ? 900 : 800, fontFamily: ST.editorial ? FONT_SERIF : undefined, lineHeight: 1.22, color: ST.editorial ? INK : C.white, textShadow: ST.editorial ? "none" : SHADOW, marginTop: 10, width: Q_TEXT_W, overflowWrap: "break-word" }}>
          {tokens.map((t, i) => {
            const at = t0 + ((t1 - t0) * i) / Math.max(1, tokens.length);
            const o = interpolate(frame, [at, at + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <React.Fragment key={i}>
                <span
                  style={{
                    display: "inline-block",
                    opacity: o,
                    transform: `translateY(${(1 - o) * 18}px)`,
                    ...(t.hl ? { background: C.neon, color: C.onAccent, borderRadius: ST.editorial ? 2 : 10, padding: "0 12px", margin: "2px 0", textShadow: "none" } : {}),
                  }}
                >
                  {t.w}
                </span>{" "}
              </React.Fragment>
            );
          })}
        </div>
        {cw.name ? (
          <div style={{ marginTop: 40, display: "flex", flexDirection: "column", alignItems: "center", clipPath: `inset(0 ${(1 - nameIn) * 50}% 0 ${(1 - nameIn) * 50}%)` }}>
            <div style={{ background: C.neon, color: C.onAccent, fontSize: Math.min(34, Math.floor((Q_TEXT_W - 40) / Math.max(1, cw.name.length * 0.68))), fontWeight: 900, padding: "8px 20px", borderRadius: 8, letterSpacing: 1, textTransform: "uppercase", whiteSpace: "nowrap", textAlign: "center" }}>
              {cw.name}
            </div>
            {cw.role ? <div style={{ marginTop: 10, color: ST.editorial ? "rgba(20,20,20,0.8)" : "rgba(255,255,255,0.8)", fontSize: 30, fontWeight: 700 }}>{cw.role}</div> : null}
          </div>
        ) : null}
        {cw.source ? <div style={{ marginTop: 18, color: ST.editorial ? "rgba(20,20,20,0.6)" : "rgba(255,255,255,0.55)", fontSize: 22, fontWeight: 700, opacity: nameIn }}>{cw.source}</div> : null}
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
  const outTr = cw.chainOut ? "cut" : cw.out ?? "zoom";
  const a = transitionStyle(inTr, pin, `i${cw.start}`);
  const b: { style: React.CSSProperties; flash: number; bar?: number } = frame >= len - T_OUT ? transitionStyle(outTr, pout, `o${cw.start}`, true) : { style: {}, flash: 0 };
  const body =
    cw.kind === "kinetic" ? (
      <Kinetic cw={cw} />
    ) : cw.kind === "quote" ? (
      <Quote cw={cw} />
    ) : cw.kind === "object" ? (
      <ObjectShot cw={cw} />
    ) : cw.kind === "logos" ? (
      <Logos cw={cw} />
    ) : cw.kind === "anim" ? (
      <AnimShot cw={cw} />
    ) : (
      <>
        <Footage cw={cw} />
        {cw.lines?.length ? <FootageText cw={cw} /> : null}
      </>
    );
  const flash = Math.max(a.flash, b.flash);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {cw.chainIn && frame < T_IN ? <AbsoluteFill style={{ background: "#07090a" }} /> : null}
      <AbsoluteFill style={b.style}>
        <AbsoluteFill style={a.style}>{body}</AbsoluteFill>
      </AbsoluteFill>
      {flash > 0.01 ? <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.7, mixBlendMode: "screen" }} /> : null}
      {[a.bar, b.bar].map((x, i) =>
        x !== undefined ? <div key={i} style={{ position: "absolute", top: 0, bottom: 0, left: x * 1180 - 110, width: 110, background: C.neon, boxShadow: "0 0 30px rgba(0,0,0,0.4)" }} /> : null,
      )}
    </AbsoluteFill>
  );
};
