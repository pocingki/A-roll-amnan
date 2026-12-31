import React from "react";
import { Easing, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Broll } from "../types";
import { C, toneColor, txt , ST, FONT_SERIF } from "../theme";
import { Icon } from "../components/Icon";
import { AnimBody } from "./anim";

type Of<T extends Broll["type"]> = Extract<Broll, { type: T }>;

const useAnim = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = (delayFrames: number, damping = 13) => spring({ frame: frame - delayFrames, fps, config: { damping, stiffness: 150 } });
  return { frame, fps, sp };
};

const card: React.CSSProperties = {
  // dasar gelap pekat: tetap kontras walau latarnya foto terang / hijau
  background: "linear-gradient(160deg, rgba(22,28,25,0.92), rgba(8,11,10,0.9))",
  border: `2px solid rgba(200,255,46,0.4)`,
  borderRadius: 36,
  boxShadow: "0 30px 60px rgba(0,0,0,0.45)",
};

// Waktu kemunculan tiap item: pakai `times` (detik absolut) bila ada,
// kalau tidak, dibagi rata dalam 65% awal durasi scene.
const itemDelays = (n: number, b: Broll, fps: number, times?: number[]) =>
  Array.from({ length: n }).map((_, i) =>
    times && times[i] !== undefined
      ? Math.max(0, Math.round((times[i] - b.start) * fps))
      : Math.round(8 + (i * ((b.end - b.start) * fps * 0.65)) / Math.max(1, n)),
  );

export const itemTimes = itemDelays;

const Stat: React.FC<{ b: Of<"stat"> }> = ({ b }) => {
  const { frame, fps, sp } = useAnim();
  const dur = (b.end - b.start) * fps;
  const p = interpolate(frame, [6, Math.max(12, dur * 0.55)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const dec = (String(b.value).split(".")[1] ?? "").length; // 20.9 → "20,9"
  const shown = dec ? (b.value * p).toLocaleString("id-ID", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : Math.round(b.value * p).toLocaleString("id-ID");
  const icon = sp(0, 10);
  const label = sp(12);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30, width: 940 }}>
      <div style={{ position: "relative", width: 230, height: 230, transform: `scale(${icon})` }}>
        <svg width={230} height={230} style={{ position: "absolute", inset: 0, transform: `rotate(${frame * 2}deg)` }}>
          <circle cx={115} cy={115} r={105} stroke={C.neon} strokeWidth={6} fill="none" strokeDasharray="40 22" opacity={0.7} />
        </svg>
        <div style={{ position: "absolute", inset: 28, borderRadius: 999, background: C.neon, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 60px ${C.neonGlow}` }}>
          <Icon name={b.icon ?? "TrendingUp"} size={96} color="#111" />
        </div>
      </div>
      <div style={{ color: txt(C.neon), fontSize: shown.length > 7 ? 150 : 180, fontWeight: 800, lineHeight: 1, textShadow: `0 0 40px ${C.neonGlow}`, whiteSpace: "nowrap" }}>
        {b.prefix ?? ""}
        {shown}
        <span style={{ fontSize: "0.5em" }}>{b.suffix ?? ""}</span>
      </div>
      <div style={{ ...card, color: C.white, fontSize: 46, fontWeight: 700, padding: "22px 40px", textAlign: "center", opacity: label, transform: `translateY(${interpolate(label, [0, 1], [40, 0])}px)` }}>
        {b.label}
      </div>
    </div>
  );
};

const Checklist: React.FC<{ b: Of<"checklist"> }> = ({ b }) => {
  const { fps, sp } = useAnim();
  const delays = itemDelays(b.items.length, b, fps, b.times);
  const mode = b.mode ?? "check";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 920 }}>
      {b.items.map((it, i) => {
        const a = sp(delays[i], 12);
        const col = mode === "cross" ? C.red : C.neon;
        return (
          <div key={i} style={{ ...card, display: "flex", alignItems: "center", gap: 28, padding: "26px 34px", opacity: a, transform: `translateX(${interpolate(a, [0, 1], [300, 0])}px)` }}>
            <div style={{ width: 100, height: 100, flexShrink: 0, borderRadius: 24, background: col, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 30px ${col}`, transform: `scale(${interpolate(a, [0, 1], [0.3, 1])})` }}>
              {mode === "number" ? (
                <span style={{ fontSize: 50, fontWeight: 800, color: C.onAccent }}>{i + 1}</span>
              ) : (
                <Icon name={mode === "cross" ? "X" : "Check"} size={58} color="#111" strokeWidth={3.5} />
              )}
            </div>
            <div style={{ color: C.white, fontSize: 58, fontWeight: 800, lineHeight: 1.1 }}>{it}</div>
          </div>
        );
      })}
    </div>
  );
};

const Locations: React.FC<{ b: Of<"locations"> }> = ({ b }) => {
  const { fps, sp } = useAnim();
  const delays = itemDelays(b.items.length, b, fps, b.times);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, width: 920 }}>
      {b.items.map((it, i) => {
        const a = sp(delays[i], 11);
        const col = toneColor(it.tone);
        return (
          <div key={i} style={{ ...card, display: "flex", alignItems: "center", gap: 26, padding: "24px 30px", opacity: a, transform: `translateY(${interpolate(a, [0, 1], [80, 0])}px) scale(${interpolate(a, [0, 1], [0.9, 1])})` }}>
            <div style={{ transform: `translateY(${interpolate(a, [0, 1], [-60, 0])}px)` }}>
              <Icon name="MapPin" size={78} color={col} fill="rgba(200,255,46,0.15)" />
            </div>
            <div style={{ flex: 1, color: C.white, fontSize: 52, fontWeight: 800 }}>{it.name}</div>
            {it.status ? (
              <div style={{ padding: "12px 24px", borderRadius: 999, border: `3px solid ${col}`, color: txt(col), fontSize: 32, fontWeight: 800, whiteSpace: "nowrap" }}>
                {it.status}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

const Timeline: React.FC<{ b: Of<"timeline"> }> = ({ b }) => {
  const { frame, fps, sp } = useAnim();
  const n = b.stages.length;
  const fill = interpolate(frame, [10, 10 + fps * 1.2], [0, b.active / Math.max(1, n - 1)], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const rowH = 150;
  const pulse = 0.5 + 0.5 * Math.sin(frame / 5);
  return (
    <div style={{ position: "relative", width: 860, height: rowH * (n - 1) + 110 }}>
      <div style={{ position: "absolute", left: 52, top: 55, width: 8, height: rowH * (n - 1), background: "rgba(255,255,255,0.15)", borderRadius: 4 }} />
      <div style={{ position: "absolute", left: 52, top: 55, width: 8, height: rowH * (n - 1) * fill, background: C.neon, borderRadius: 4, boxShadow: `0 0 20px ${C.neon}` }} />
      {b.stages.map((s, i) => {
        const a = sp(i * 5);
        const done = i < b.active;
        const on = i === b.active;
        const col = on || done ? C.neon : "rgba(255,255,255,0.35)";
        return (
          <div key={i} style={{ position: "absolute", top: i * rowH, left: 0, right: 0, height: 110, display: "flex", alignItems: "center", gap: 36, opacity: a }}>
            <div style={{ width: 112, height: 112, borderRadius: 56, background: on ? C.neon : C.bg, border: `6px solid ${col}`, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: on ? `0 0 ${30 + 30 * pulse}px ${C.neon}` : "none" }}>
              {done ? <Icon name="Check" size={56} color={C.neon} strokeWidth={3.5} /> : <span style={{ fontSize: 46, fontWeight: 800, color: on ? "#111" : col }}>{i + 1}</span>}
            </div>
            <div style={{ color: on ? txt(C.neon) : done ? C.white : C.muted, fontSize: on ? 60 : 48, fontWeight: 800 }}>
              {s}
              {on && b.caption ? <div style={{ color: C.white, fontSize: 34, fontWeight: 700, marginTop: 4 }}>{b.caption}</div> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Warning: React.FC<{ b: Of<"warning"> }> = ({ b }) => {
  const { frame, fps, sp } = useAnim();
  const big = sp(0, 8);
  const pulse = 1 + 0.06 * Math.sin(frame / 4);
  const items = b.items ?? [];
  const delays = itemDelays(items.length, b, fps).map((d) => d + 10);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36, width: 940 }}>
      <div style={{ transform: `scale(${big * pulse})`, filter: `drop-shadow(0 0 50px rgba(255,77,77,0.7))` }}>
        <Icon name={b.icon ?? "TriangleExclamationPoint"} size={260} color={C.red} strokeWidth={2} />
      </div>
      <div style={{ color: C.white, fontSize: 70, fontWeight: 800, textAlign: "center", lineHeight: 1.08, opacity: sp(8) }}>{b.title}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, justifyContent: "center" }}>
        {items.map((it, i) => {
          const a = sp(delays[i], 10);
          return (
            <div key={i} style={{ padding: "16px 30px", borderRadius: 999, background: "rgba(255,77,77,0.14)", border: `3px solid ${C.red}`, color: C.white, fontSize: 40, fontWeight: 800, transform: `scale(${a})` }}>
              {it}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Compare: React.FC<{ b: Of<"compare"> }> = ({ b }) => {
  const { sp } = useAnim();
  const col = (side: { good?: boolean }, a: number) => {
    const good = side.good ?? false;
    const c = good ? C.neon : C.red;
    return { c, good, a };
  };
  const sides = [col(b.left, sp(0)), col(b.right, sp(12))];
  const data = [b.left, b.right];
  const vs = sp(8, 8);
  return (
    <div style={{ position: "relative", display: "flex", gap: 30, width: 960, alignItems: "stretch" }}>
      {data.map((d, i) => {
        const { c, good, a } = sides[i];
        return (
          <div key={i} style={{ ...card, flex: 1, borderColor: c, padding: "40px 28px", display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: a, transform: `translateX(${interpolate(a, [0, 1], [i === 0 ? -200 : 200, 0])}px)` }}>
            <div style={{ width: 120, height: 120, borderRadius: 60, background: c, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 0 40px ${c}` }}>
              <Icon name={good ? "Check" : "X"} size={76} color="#111" strokeWidth={3.5} />
            </div>
            <div style={{ color: txt(c), fontSize: 50, fontWeight: 800, textAlign: "center", lineHeight: 1.1 }}>{d.title}</div>
            {(d.items ?? []).map((it, j) => (
              <div key={j} style={{ color: C.white, fontSize: 36, fontWeight: 700, textAlign: "center" }}>
                {it}
              </div>
            ))}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: "50%", top: "50%", width: 110, height: 110, marginLeft: -55, marginTop: -55, borderRadius: 55, background: C.bg, border: `5px solid ${C.white}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.white, fontSize: 44, fontWeight: 800, transform: `scale(${vs})` }}>
        VS
      </div>
    </div>
  );
};

const Statement: React.FC<{ b: Of<"statement"> }> = ({ b }) => {
  const { frame, fps } = useAnim();
  const words = b.text.split(/\s+/);
  const span = Math.max(1, (b.end - b.start) * fps * 0.5);
  const hl = (b.highlight ?? []).map((h) => h.toLowerCase());
  const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, "");
  return (
    <div style={{ width: 920, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 22px" }}>
      {words.map((w, i) => {
        const at = 4 + (i * span) / words.length;
        const a = spring({ frame: frame - at, fps, config: { damping: 12 } });
        const isHl = hl.some((h) => h.split(/\s+/).map(norm).includes(norm(w)));
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              color: isHl ? (ST.editorial ? C.onAccent : txt(C.neon)) : C.white,
              fontSize: (words.length > 10 ? 80 : 100) * (ST.editorial ? 0.92 : 1),
              fontWeight: ST.editorial ? 900 : 800,
              fontFamily: ST.editorial ? FONT_SERIF : undefined,
              lineHeight: 1.12,
              ...(ST.editorial && isHl ? { background: C.neon, padding: "0 14px 6px", transform: `translateY(${interpolate(a, [0, 1], [50, 0])}px)` } : {}),
              opacity: a,
              transform: `translateY(${interpolate(a, [0, 1], [50, 0])}px)`,
              textShadow: isHl ? `0 0 34px ${C.neonGlow}` : "none",
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

const Icons: React.FC<{ b: Of<"icons"> }> = ({ b }) => {
  const { fps, sp } = useAnim();
  const delays = itemDelays(b.items.length, b, fps, b.times);
  const cols = b.items.length === 4 ? 2 : Math.min(3, b.items.length);
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 40, width: 960 }}>
      {b.items.map((it, i) => {
        const a = sp(delays[i], 9);
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20, transform: `scale(${a})`, opacity: a }}>
            <div style={{ ...card, width: 250, height: 250, display: "flex", alignItems: "center", justifyContent: "center", borderColor: C.neon }}>
              <Icon name={it.icon} size={140} color={C.neon} />
            </div>
            <div style={{ color: C.white, fontSize: 48, fontWeight: 800, textAlign: "center", lineHeight: 1.1 }}>{it.label}</div>
          </div>
        );
      })}
    </div>
  );
};

const Phone: React.FC<{ b: Of<"phone"> }> = ({ b }) => {
  const { frame, sp } = useAnim();
  const a = sp(0, 14);
  const isVideo = /\.(mp4|mov|webm)$/i.test(b.src);
  const tilt = interpolate(a, [0, 1], [25, -8]) + Math.sin(frame / 30) * 2;
  return (
    <div style={{ perspective: 1800, display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
      <div style={{ width: 500, height: 1000, borderRadius: 70, padding: 18, background: "linear-gradient(145deg,#2a2d2c,#0b0c0c)", border: "3px solid #3a3e3c", boxShadow: `0 40px 80px rgba(0,0,0,0.6), 0 0 60px rgba(${C.deepRgb},0.25)`, transform: `rotateY(${tilt}deg) rotateX(6deg) scale(${interpolate(a, [0, 1], [0.8, 0.98])})` }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 54, overflow: "hidden", background: "#000" }}>
          {isVideo ? (
            <OffthreadVideo src={staticFile(b.src)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <Img src={staticFile(b.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          )}
        </div>
      </div>
      {b.caption ? <div style={{ color: txt(C.neon), fontSize: 44, fontWeight: 800 }}>{b.caption}</div> : null}
    </div>
  );
};

const Photo: React.FC<{ b: Of<"photo"> }> = ({ b }) => {
  const { frame, sp } = useAnim();
  const a = sp(0, 13);
  const lab = sp(10, 11);
  const isVideo = /\.(mp4|mov|webm)$/i.test(b.src);
  const fit = b.contain ? "contain" : "cover";
  const media: React.CSSProperties = { width: "100%", height: "100%", objectFit: fit, objectPosition: b.focus ?? "50% 25%", filter: b.blur ? `blur(${b.blur}px)` : undefined };
  const z = 1 + frame * 0.0008 + (b.blur ? 0.12 : 0); // blur: perbesar sedikit supaya tepi buram tidak tembus
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 920 }}>
      <div
        style={{
          width: 920,
          height: 620,
          borderRadius: 36,
          overflow: "hidden",
          border: `5px solid ${C.neon}`,
          boxShadow: `0 30px 60px rgba(0,0,0,0.55), 0 0 50px ${C.neonGlow}`,
          background: "#0b0d0c",
          opacity: a,
          transform: `scale(${interpolate(a, [0, 1], [0.85, 1])}) rotate(${interpolate(a, [0, 1], [-3, 0])}deg)`,
        }}
      >
        <div style={{ width: "100%", height: "100%", transform: `scale(${b.contain ? 1 : z})` }}>
          {isVideo ? <OffthreadVideo src={staticFile(b.src)} muted style={media} /> : <Img src={staticFile(b.src)} style={media} />}
        </div>
      </div>
      {b.label ? (
        <div
          style={{
            marginTop: -40,
            padding: "14px 36px",
            borderRadius: 999,
            background: C.neon,
            color: C.onAccent,
            fontSize: 48,
            fontWeight: 800,
            boxShadow: `0 0 30px ${C.neonGlow}`,
            transform: `scale(${lab})`,
            maxWidth: 860,
            textAlign: "center",
          }}
        >
          {b.label}
        </div>
      ) : null}
      {b.caption ? <div style={{ marginTop: 14, color: C.white, fontSize: 36, fontWeight: 700, textAlign: "center", opacity: lab }}>{b.caption}</div> : null}
    </div>
  );
};

export const BrollBody: React.FC<{ b: Broll }> = ({ b }) => {
  switch (b.type) {
    case "stat":
      return <Stat b={b} />;
    case "checklist":
      return <Checklist b={b} />;
    case "locations":
      return <Locations b={b} />;
    case "timeline":
      return <Timeline b={b} />;
    case "warning":
      return <Warning b={b} />;
    case "compare":
      return <Compare b={b} />;
    case "statement":
      return <Statement b={b} />;
    case "icons":
      return <Icons b={b} />;
    case "phone":
      return <Phone b={b} />;
    case "anim":
      return <AnimBody p={{ scene: b.scene, start: b.start, end: b.end, beats: b.beats, tags: b.tags, texts: b.texts, count: b.count, compact: true }} />;
    case "photo":
      return <Photo b={b} />;
  }
};
