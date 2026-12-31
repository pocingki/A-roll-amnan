import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, SHADOW } from "../theme";
import { Icon } from "../components/Icon";
import { Human, SCENES2, TALL_H, TALL_SCENES as TALL2 } from "./anim2";
import { SCENES3 } from "./anim3";
const TALL_SCENES = { has: (s?: string) => !!s && (TALL2.has(s) || s in SCENES3) };

// Animasi ilustrasi (SVG) yang mengikuti ucapan. Kanvas desain 960 x 640.
// Tiap adegan menerima `beats` (detik absolut: kapan aksi utama terjadi) dan `tags`
// (pita teks yang berganti, mis. "578 rumah" lalu "Rp300 miliar").
export type AnimScene =
  | "house-fire-rebuild"
  | "school-repair"
  | "budget-stamp"
  | "calendar"
  | "truck-delivery"
  | "factory"
  | "house-wait"
  | "evidence-swap"
  | "police-lineup"
  | "evidence-missing"
  | "court-gavel"
  | "hold-promise"
  | "wealth-vs-salary"
  | "door-missing"
  | "number-drop"
  | "kitchen-prep"
  | "harbor-build"
  | "tv-news"
  | "family-table"
  | "deal-handshake"
  | "lng-plant"
  | "worker-crowd"
  | "long-road"
  | "local-economy"
  | "thanks-workers"
  | "leaked-list"
  | "midnight-meeting"
  | "data-edit"
  | "staff-order"
  | "knock-ignored"
  | "world-react"
  | "loud-soft"
  | "mosque-gather"
  | "mosque-coop"
  | "mosque-kiosk";
export const ANIM_SCENES: AnimScene[] = [
  "house-fire-rebuild",
  "school-repair",
  "budget-stamp",
  "calendar",
  "truck-delivery",
  "factory",
  "house-wait",
  "evidence-swap",
  "police-lineup",
  "evidence-missing",
  "court-gavel",
  "hold-promise",
  "wealth-vs-salary",
  "door-missing",
  "number-drop",
  "kitchen-prep",
  "harbor-build",
  "tv-news",
  "family-table",
  "deal-handshake",
  "lng-plant",
  "worker-crowd",
  "long-road",
  "local-economy",
  "thanks-workers",
  "leaked-list",
  "midnight-meeting",
  "data-edit",
  "staff-order",
  "knock-ignored",
  "world-react",
  "loud-soft",
  "mosque-gather",
  "mosque-coop",
  "mosque-kiosk",
];

export type AnimProps = {
  scene: AnimScene;
  start: number; // detik mulai adegan (start B-roll/cutaway)
  end: number;
  beats?: number[];
  tags?: { at: number; text: string }[];
  texts?: Record<string, string>;
  count?: number;
  compact?: boolean; // B-roll di atas kepala: pita teks ditumpuk di dalam kanvas (gambar lebih besar)
};

export const ANIM_W = 960;
export const ANIM_H = 640;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const useT = (start: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = (sec: number | undefined, fallback: number) => (sec === undefined ? fallback : Math.round((sec - start) * fps));
  const sp = (f0: number, damping = 12, stiffness = 160) => spring({ frame: frame - f0, fps, config: { damping, stiffness } });
  return { frame, fps, at, sp };
};

// ---------- bahan gambar ----------
const ROOF = "#8b1d22";
const WALL = "#e9e2d4";
const WALL_DARK = "#2a2522";
const GLASS = "#9fd3ff";

const Flame: React.FC<{ x: number; y: number; s: number; seed: number; frame: number }> = ({ x, y, s, seed, frame }) => {
  const w = 1 + Math.sin(frame / 2.3 + seed * 1.7) * 0.12;
  const h = 1 + Math.sin(frame / 1.7 + seed) * 0.18;
  const sway = Math.sin(frame / 3 + seed * 2) * 8;
  return (
    <g transform={`translate(${x},${y}) scale(${s * w},${s * h})`}>
      <path d={`M0,0 C-46,-30 -40,-80 ${-8 + sway},-150 C10,-100 44,-70 46,-34 C48,-12 30,0 0,0 Z`} fill="#ff4d1f" opacity={0.95} />
      <path d={`M0,0 C-24,-20 -22,-56 ${-2 + sway * 0.6},-100 C10,-66 26,-44 26,-22 C26,-8 16,0 0,0 Z`} fill="#ffb21f" />
      <path d={`M0,0 C-10,-10 -10,-30 ${sway * 0.3},-52 C8,-34 12,-20 12,-10 C12,-4 6,0 0,0 Z`} fill="#fff3a0" />
    </g>
  );
};

const Smoke: React.FC<{ x: number; y: number; frame: number; amount: number }> = ({ x, y, frame, amount }) => (
  <g opacity={amount}>
    {Array.from({ length: 7 }).map((_, i) => {
      const life = ((frame + i * 9) % 60) / 60;
      const dx = Math.sin(i * 2.1 + frame / 20) * 40 + (i - 3) * 22;
      return <circle key={i} cx={x + dx} cy={y - life * 260} r={30 + life * 50} fill="#3b3b3b" opacity={(1 - life) * 0.55} />;
    })}
  </g>
);

const Sparks: React.FC<{ x: number; y: number; frame: number; on: number }> = ({ x, y, frame, on }) => (
  <g opacity={on}>
    {Array.from({ length: 8 }).map((_, i) => {
      const a = (i / 8) * Math.PI * 2 + frame / 6;
      const r = 26 + ((frame * 3 + i * 11) % 30);
      return <circle key={i} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={4} fill="#ffd84a" />;
    })}
  </g>
);

// rumah: dinding dibangun dari bawah (build 0..1), atap jatuh (roof 0..1)
const House: React.FC<{ x: number; y: number; w: number; h: number; build: number; roof: number; char: number; lights: number; sink?: number }> = ({
  x,
  y,
  w,
  h,
  build,
  roof,
  char,
  lights,
  sink = 0,
}) => {
  const rows = 7;
  const rowH = h / rows;
  const wallCol = char > 0 ? mix(WALL, WALL_DARK, char) : WALL;
  const roofCol = char > 0 ? mix(ROOF, "#1b1412", char) : ROOF;
  return (
    <g transform={`translate(0, ${sink * h * 0.9}) `} opacity={1 - sink * 0.9}>
      {Array.from({ length: rows }).map((_, r) => {
        const k = r / rows;
        const on = interpolate(build, [k, k + 1 / rows], [0, 1], clamp);
        if (on <= 0) return null;
        const ry = y + h - (r + 1) * rowH;
        return (
          <g key={r} opacity={on} transform={`translate(0, ${(1 - on) * -40})`}>
            <rect x={x} y={ry} width={w} height={rowH + 1} fill={wallCol} />
            {Array.from({ length: 6 }).map((_, c) => (
              <line key={c} x1={x + ((c + (r % 2) * 0.5) * w) / 6} y1={ry} x2={x + ((c + (r % 2) * 0.5) * w) / 6} y2={ry + rowH} stroke="rgba(0,0,0,0.12)" strokeWidth={2} />
            ))}
            <line x1={x} y1={ry} x2={x + w} y2={ry} stroke="rgba(0,0,0,0.12)" strokeWidth={2} />
          </g>
        );
      })}
      {build > 0.95 ? (
        <g>
          <rect x={x + w * 0.42} y={y + h * 0.48} width={w * 0.16} height={h * 0.52} rx={6} fill={char > 0.3 ? "#120e0c" : "#6b3b22"} />
          {[0.12, 0.7].map((fx, i) => (
            <g key={i}>
              <rect x={x + w * fx} y={y + h * 0.28} width={w * 0.18} height={h * 0.26} rx={6} fill={char > 0.3 ? "#100c0a" : lights > 0 ? mix("#33424d", "#ffd877", lights) : "#33424d"} />
              <line x1={x + w * (fx + 0.09)} y1={y + h * 0.28} x2={x + w * (fx + 0.09)} y2={y + h * 0.54} stroke={wallCol} strokeWidth={5} />
            </g>
          ))}
        </g>
      ) : null}
      {roof > 0 ? (
        <polygon
          points={`${x - 30},${y} ${x + w / 2},${y - h * 0.62} ${x + w + 30},${y}`}
          fill={roofCol}
          transform={`translate(0, ${(1 - roof) * -260})`}
          opacity={Math.min(1, roof * 2)}
        />
      ) : null}
    </g>
  );
};

const Person: React.FC<{ x: number; y: number; s?: number; color?: string; bob?: number }> = ({ x, y, s = 1, color = "#f2f2f2", bob = 0 }) => (
  <g transform={`translate(${x}, ${y + bob}) scale(${s})`}>
    <circle cx={0} cy={-92} r={20} fill="#e0b08a" />
    <rect x={-22} y={-70} width={44} height={56} rx={16} fill={color} />
    <rect x={-18} y={-18} width={14} height={18} rx={5} fill="#2b2b2b" />
    <rect x={4} y={-18} width={14} height={18} rx={5} fill="#2b2b2b" />
  </g>
);

const Ground: React.FC<{ y?: number }> = ({ y = 560 }) => (
  <g>
    <ellipse cx={480} cy={y + 8} rx={420} ry={26} fill="rgba(255,255,255,0.07)" />
    <line x1={70} y1={y} x2={890} y2={y} stroke="rgba(255,255,255,0.25)" strokeWidth={4} strokeLinecap="round" />
  </g>
);

function mix(a: string, b: string, t: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r1, g1, b1] = p(a);
  const [r2, g2, b2] = p(b);
  const m = (u: number, v: number) => Math.round(u + (v - u) * Math.max(0, Math.min(1, t)));
  return `rgb(${m(r1, r2)},${m(g1, g2)},${m(b1, b2)})`;
}

// ---------- adegan ----------
const HouseFireRebuild: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const fire = at(p.beats?.[0], 30);
  const rebuild = at(p.beats?.[1], 70);
  const pop = sp(0);
  const burning = interpolate(frame, [fire, fire + 10], [0, 1], clamp) * interpolate(frame, [rebuild, rebuild + 8], [1, 0], clamp);
  const char = interpolate(frame, [fire, fire + 18], [0, 1], clamp);
  const sink = interpolate(frame, [rebuild + 4, rebuild + 14], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const build = interpolate(frame, [rebuild + 14, rebuild + 42], [0, 1], clamp);
  const roof = interpolate(frame, [rebuild + 42, rebuild + 52], [0, 1], { ...clamp, easing: Easing.bounce });
  const lights = interpolate(frame, [rebuild + 54, rebuild + 62], [0, 1], clamp);
  const check = sp(rebuild + 60, 10);
  const shake = burning > 0.5 ? Math.sin(frame * 1.3) * 2 : 0;
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Ground />
      <Smoke x={480} y={250} frame={frame} amount={burning} />
      <g transform={`translate(${480 + shake}, 560) scale(${pop}) translate(-480,-560)`}>
        {frame < rebuild + 14 ? <House x={300} y={290} w={360} h={270} build={1} roof={1} char={char} lights={0} sink={sink} /> : null}
        {frame >= rebuild + 14 ? <House x={300} y={290} w={360} h={270} build={build} roof={roof} char={0} lights={lights} /> : null}
        {frame >= rebuild + 14 && build < 1 ? (
          // derek kecil: balok naik
          <g>
            <line x1={720} y1={560} x2={720} y2={150} stroke={C.neon} strokeWidth={10} />
            <line x1={720} y1={160} x2={440} y2={160} stroke={C.neon} strokeWidth={10} />
            <line x1={480 + Math.sin(frame / 5) * 30} y1={160} x2={480 + Math.sin(frame / 5) * 30} y2={230} stroke="#ddd" strokeWidth={3} />
            <rect x={455 + Math.sin(frame / 5) * 30} y={230} width={50} height={26} fill={WALL} />
          </g>
        ) : null}
      </g>
      {burning > 0
        ? [
            [340, 330, 1.2],
            [430, 300, 1.6],
            [530, 290, 1.8],
            [620, 330, 1.3],
            [480, 420, 1.0],
            [380, 470, 0.9],
            [590, 460, 1.0],
          ].map(([x, y, s], i) => <Flame key={i} x={x} y={y} s={s * burning * 0.9} seed={i} frame={frame} />)
        : null}
      {check > 0 ? (
        <g transform={`translate(700, 300) scale(${check})`}>
          <circle r={46} fill={C.neon} />
          <path d="M-20,2 L-5,18 L22,-14" stroke="#fff" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ) : null}
    </svg>
  );
};

const SchoolRepair: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const repair = at(p.beats?.[0], 30);
  const kids = at(p.beats?.[1], 80);
  const pop = sp(0);
  const wins = [0, 1, 2, 3, 4, 5];
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Ground />
      <g transform={`translate(480,560) scale(${pop}) translate(-480,-560)`}>
        {/* tiang bendera */}
        <line x1={480} y1={170} x2={480} y2={60} stroke="#ddd" strokeWidth={5} />
        <rect x={482} y={62} width={70} height={22} fill="#e5262f" />
        <rect x={482} y={84} width={70} height={22} fill="#fff" />
        <polygon points="160,250 480,170 800,250" fill={ROOF} />
        <rect x={180} y={250} width={600} height={310} fill={WALL} />
        <rect x={180} y={250} width={600} height={34} fill="#cfc6b4" />
        <text x={480} y={275} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={24} fill="#5a4a3a">
          SEKOLAH
        </text>
        {wins.map((i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const wx = 220 + col * 200 + (col === 1 ? 0 : 0);
          const wy = 310 + row * 120;
          const fixed = interpolate(frame, [repair + 10 + i * 6, repair + 16 + i * 6], [0, 1], clamp);
          if (col === 1 && row === 1) return null; // pintu
          return (
            <g key={i}>
              <rect x={wx} y={wy} width={120} height={84} rx={6} fill={mix("#2b2f33", GLASS, fixed)} stroke="#8a7c68" strokeWidth={6} />
              <polyline points={`${wx + 20},${wy + 10} ${wx + 55},${wy + 45} ${wx + 40},${wy + 60} ${wx + 90},${wy + 80}`} stroke="#ddd" strokeWidth={3} fill="none" opacity={1 - fixed} />
              <line x1={wx + 60} y1={wy} x2={wx + 60} y2={wy + 84} stroke="#8a7c68" strokeWidth={4} />
              {fixed > 0.5 ? <rect x={wx + 10} y={wy + 8} width={14} height={40} fill="#fff" opacity={0.5} transform={`skewX(-15)`} /> : null}
            </g>
          );
        })}
        {/* pintu */}
        {(() => {
          const open = interpolate(frame, [kids, kids + 10], [0, 1], clamp);
          return (
            <g>
              <rect x={430} y={430} width={100} height={130} fill="#2a1a10" />
              <rect x={430} y={430} width={100 * (1 - open * 0.75)} height={130} fill="#7a4a2a" />
            </g>
          );
        })()}
      </g>
      {/* palu memperbaiki */}
      {frame >= repair && frame < repair + 60
        ? (() => {
            const k = Math.floor((frame - repair) / 10);
            const wx = 280 + (k % 3) * 200;
            const wy = 330 + (k >= 3 ? 120 : 0);
            const swing = Math.sin((frame - repair) * 0.9) * 35;
            return (
              <g>
                <g transform={`translate(${wx + 90}, ${wy - 20}) rotate(${-30 + swing})`}>
                  <rect x={-6} y={0} width={12} height={90} rx={4} fill="#a06a3a" />
                  <rect x={-28} y={-12} width={56} height={26} rx={5} fill="#9aa3ab" />
                </g>
                <Sparks x={wx + 70} y={wy + 30} frame={frame} on={0.9} />
              </g>
            );
          })()
        : null}
      {/* anak-anak berjalan masuk */}
      {[0, 1, 2].map((i) => {
        const t = frame - kids - i * 6;
        if (t < 0) return null;
        const x = interpolate(t, [0, 40], [60 + i * 70, 400 + i * 60], { ...clamp, easing: Easing.out(Easing.quad) });
        const fade = interpolate(t, [36, 50], [1, 0.0], clamp);
        return (
          <g key={i} opacity={fade}>
            <Person x={x} y={560} s={0.9} color={i === 1 ? C.neon : "#ffffff"} bob={Math.abs(Math.sin(t / 3)) * -8} />
            <rect x={x - 30} y={490 + Math.abs(Math.sin(t / 3)) * -8} width={14} height={34} rx={5} fill="#3b6ea8" />
          </g>
        );
      })}
    </svg>
  );
};

const BudgetStamp: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const amountF = at(p.beats?.[0], 20);
  const stampF = at(p.beats?.[1], 60);
  const paper = sp(0, 14);
  const amount = sp(amountF, 10);
  const st = interpolate(frame, [stampF - 6, stampF], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const hit = frame >= stampF ? Math.exp(-(frame - stampF) / 4) : 0;
  const t = p.texts ?? {};
  return (
    <div style={{ position: "relative", width: ANIM_W, height: ANIM_H, fontFamily: FONT }}>
      <div
        style={{
          position: "absolute",
          left: 250,
          top: 30,
          width: 460,
          height: 580,
          background: "#fbfaf6",
          borderRadius: 18,
          boxShadow: "0 30px 70px rgba(0,0,0,0.6)",
          transform: `translateY(${interpolate(paper, [0, 1], [200, 0]) + hit * 12}px) rotate(${-3 + hit * 1.5}deg) scale(${paper})`,
          padding: "46px 44px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: 3, color: "#666" }}>{t.title ?? "ANGGARAN"}</div>
        {t.date ? <div style={{ fontSize: 30, fontWeight: 700, color: "#333", marginTop: 10 }}>{t.date}</div> : null}
        <div style={{ height: 3, background: "#ddd", margin: "26px 0" }} />
        <div style={{ fontSize: Math.min(76, Math.floor(372 / Math.max(1, (t.amount ?? "").length * 0.56))), fontWeight: 900, color: "#111", lineHeight: 1, opacity: amount, transform: `scale(${interpolate(amount, [0, 1], [0.6, 1])})`, transformOrigin: "left center", whiteSpace: "nowrap" }}>
          {t.amount ?? ""}
        </div>
        {t.sub ? <div style={{ fontSize: 30, fontWeight: 700, color: "#555", marginTop: 14, opacity: amount }}>{t.sub}</div> : null}
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ height: 14, borderRadius: 7, background: "#e6e3dc", marginTop: i ? 20 : 40, width: `${90 - (i % 3) * 18}%` }} />
        ))}
      </div>
      {st > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 300,
            top: 330,
            width: 380,
            textAlign: "center",
            padding: "16px 0",
            border: `9px solid ${C.neon}`,
            borderRadius: 18,
            color: C.neon,
            fontSize: 64,
            fontWeight: 900,
            letterSpacing: 4,
            opacity: st,
            transform: `rotate(-12deg) scale(${interpolate(st, [0, 1], [3, 1]) + hit * 0.06})`,
            mixBlendMode: "multiply",
            background: "rgba(255,255,255,0.0)",
          }}
        >
          {t.stamp ?? "DISETUJUI"}
        </div>
      ) : null}
    </div>
  );
};

const Calendar: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, fps, at, sp } = useT(p.start);
  const n = p.count ?? 6;
  const f0 = at(p.beats?.[0], 8);
  const total = Math.round((p.end - p.start) * fps) - 12;
  const step = Math.max(4, (total - f0) / n);
  const idx = Math.max(1, Math.min(n, 1 + Math.floor((frame - f0) / step)));
  const flip = ((frame - f0) % step) / step;
  const pop = sp(0);
  const label = p.texts?.unit ?? "bulan";
  return (
    <div style={{ position: "relative", width: ANIM_W, height: ANIM_H, fontFamily: FONT, display: "flex", justifyContent: "center", alignItems: "center", perspective: 1200 }}>
      <div style={{ position: "relative", width: 420, height: 470, transform: `scale(${pop})` }}>
        <div style={{ position: "absolute", inset: 0, background: "#fbfaf6", borderRadius: 30, boxShadow: "0 30px 70px rgba(0,0,0,0.6)", overflow: "hidden" }}>
          <div style={{ height: 110, background: C.neon }} />
          <div style={{ position: "absolute", top: 110, left: 0, right: 0, bottom: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ fontSize: 230, fontWeight: 900, color: "#111", lineHeight: 1 }}>{idx}</div>
            <div style={{ fontSize: 52, fontWeight: 800, color: "#555" }}>{label}</div>
          </div>
        </div>
        {frame > f0 && idx < n ? (
          <div
            style={{
              position: "absolute",
              top: 110,
              left: 0,
              right: 0,
              height: 360,
              background: "#efece4",
              borderRadius: "0 0 30px 30px",
              transformOrigin: "top center",
              transform: `rotateX(${flip * 100}deg)`,
              opacity: 1 - flip,
            }}
          />
        ) : null}
        {[110, 300].map((x) => (
          <div key={x} style={{ position: "absolute", top: -26, left: x, width: 26, height: 70, borderRadius: 13, background: "#ccc", boxShadow: "0 4px 8px rgba(0,0,0,0.4)" }} />
        ))}
      </div>
    </div>
  );
};

const TruckDelivery: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const arrive = at(p.beats?.[0], 30);
  const x = interpolate(frame, [0, arrive], [-520, 230], { ...clamp, easing: Easing.out(Easing.cubic) });
  const moving = frame < arrive;
  const wheel = moving ? frame * 18 : arrive * 18;
  const icons = (p.texts?.icons ?? "Tractor,Shovel,Sprout").split(",");
  return (
    <div style={{ position: "relative", width: ANIM_W, height: ANIM_H }}>
      <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <line x1={0} y1={560} x2={960} y2={560} stroke="rgba(255,255,255,0.3)" strokeWidth={5} />
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={((i * 140 - frame * (moving ? 14 : 0)) % 1120 + 1120) % 1120 - 80} y={590} width={70} height={8} fill="rgba(255,255,255,0.25)" />
        ))}
        <g transform={`translate(${x}, 0)`}>
          {moving
            ? Array.from({ length: 4 }).map((_, i) => <circle key={i} cx={-30 - i * 40} cy={540 - i * 6} r={18 + i * 6} fill="rgba(200,190,170,0.25)" />)
            : null}
          <rect x={0} y={330} width={330} height={200} rx={12} fill="#f1efe9" />
          <rect x={0} y={330} width={330} height={36} rx={12} fill={C.neon} />
          <path d="M330,400 L420,400 L470,460 L470,530 L330,530 Z" fill={C.neon} />
          <path d="M345,412 L412,412 L450,458 L345,458 Z" fill={GLASS} />
          {[70, 260, 410].map((cx) => (
            <g key={cx} transform={`translate(${cx}, 540) rotate(${wheel})`}>
              <circle r={36} fill="#1d1d1d" />
              <circle r={14} fill="#9aa3ab" />
              <rect x={-3} y={-30} width={6} height={22} fill="#555" />
            </g>
          ))}
        </g>
      </svg>
      {icons.map((ic, i) => {
        const a = sp(arrive + 4 + i * 6, 9);
        if (a <= 0) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 230 + 20 + i * 110,
              top: 330 - 130,
              width: 100,
              height: 100,
              borderRadius: 22,
              background: "#1c1c1c",
              border: `4px solid ${C.neon}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `translateY(${interpolate(a, [0, 1], [140, 0])}px) scale(${a})`,
            }}
          >
            <Icon name={ic.trim()} size={60} color={C.white} />
          </div>
        );
      })}
    </div>
  );
};

const Factory: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const pop = sp(0);
  const w1 = at(p.beats?.[0], 10);
  const w2 = at(p.beats?.[1], 30);
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Smoke x={290} y={120} frame={frame} amount={0.7} />
      <g transform={`translate(480,560) scale(${pop}) translate(-480,-560)`}>
        <rect x={250} y={60} width={60} height={200} fill="#6d6d6d" />
        <path d="M120,420 L120,230 L250,170 L250,230 L380,170 L380,230 L510,170 L510,230 L640,170 L640,420 Z" fill="#cfc8ba" />
        <path d="M120,230 L250,170 L250,230 L380,170 L380,230 L510,170 L510,230 L640,170" stroke={C.neon} strokeWidth={10} fill="none" />
        {[170, 300, 430, 560].map((x) => (
          <rect key={x} x={x} y={280} width={60} height={60} rx={6} fill={mix("#33424d", "#ffd877", 0.6 + Math.sin(frame / 8 + x) * 0.2)} />
        ))}
        {/* ban berjalan */}
        <rect x={100} y={470} width={760} height={26} rx={13} fill="#3a3a3a" />
        {Array.from({ length: 9 }).map((_, i) => (
          <circle key={i} cx={120 + i * 90} cy={483} r={9} fill="#777" />
        ))}
        {Array.from({ length: 6 }).map((_, i) => {
          const bx = ((i * 150 + frame * 4) % 900) + 60;
          if (bx > 820) return null;
          return <rect key={i} x={bx} y={430} width={80} height={40} rx={10} fill={i % 2 ? "#d9a7a0" : "#e8c3b5"} stroke="#b98a7e" strokeWidth={3} />;
        })}
      </g>
      {[
        [200, w1],
        [380, w1 + 5],
        [600, w2],
        [770, w2 + 5],
      ].map(([x, f0], i) => {
        const a = sp(f0, 10);
        if (a <= 0) return null;
        return (
          <g key={i} opacity={a} transform={`translate(0, ${(1 - a) * 60})`}>
            <Person x={x} y={560} s={0.95} color={i < 2 ? C.neon : "#ffffff"} bob={Math.sin(frame / 5 + i) * 3} />
          </g>
        );
      })}
    </svg>
  );
};

const HouseWait: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, sp } = useT(p.start);
  const pop = sp(0);
  const q = sp(12, 8);
  const turn = (Math.floor(frame / 30) * 180 + interpolate(frame % 30, [20, 30], [0, 180], clamp)) % 360;
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Ground />
      <g transform={`translate(400,560) scale(${pop}) translate(-400,-560)`}>
        <House x={220} y={300} w={340} h={260} build={0.55} roof={0} char={0} lights={0} />
        {/* perancah */}
        {[200, 380, 580].map((x) => (
          <line key={x} x1={x} y1={560} x2={x} y2={250} stroke="#c9a46a" strokeWidth={8} />
        ))}
        {[300, 400].map((y) => (
          <line key={y} x1={190} y1={y} x2={590} y2={y} stroke="#c9a46a" strokeWidth={7} />
        ))}
      </g>
      <g transform={`translate(760, 330) rotate(${turn}) scale(${pop})`}>
        <path d="M-50,-80 L50,-80 L8,0 L50,80 L-50,80 L-8,0 Z" fill="none" stroke="#fff" strokeWidth={8} strokeLinejoin="round" />
        <path d={`M-34,-70 L34,-70 L0,-8 Z`} fill={C.neon} opacity={0.9} />
        <path d={`M-30,70 L30,70 L0,30 Z`} fill={C.neon} opacity={0.9} />
      </g>
      <text x={400} y={200 - Math.abs(Math.sin(frame / 7)) * 20} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={170} fill={C.neon} opacity={q} style={{ filter: "drop-shadow(0 0 20px rgba(0,0,0,0.6))" }}>
        ?
      </text>
    </svg>
  );
};

// ---------- barang bukti / polisi / pengadilan ----------
// kantong plastik barang bukti (zip merah + label). content 0 = kristal sabu, 1 = gula batu + tawas
const EvidenceBag: React.FC<{ x: number; y: number; s?: number; content: number; label: string; flip?: number; frame: number; empty?: boolean }> = ({
  x,
  y,
  s = 1,
  content,
  label,
  flip = 1,
  frame,
  empty = false,
}) => {
  const shards = [
    [-80, 60, 0], [-40, 80, 1], [0, 66, 2], [44, 84, 3], [86, 62, 4], [-62, 110, 5], [-16, 116, 6], [30, 112, 7], [72, 108, 8], [-30, 40, 9], [24, 44, 10],
  ];
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {empty ? (
        <rect x={-140} y={-150} width={280} height={330} rx={26} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={6} strokeDasharray="22 16" />
      ) : (
        <>
          <rect x={-140} y={-150} width={280} height={330} rx={26} fill="rgba(220,235,255,0.16)" stroke="rgba(255,255,255,0.7)" strokeWidth={5} />
          <rect x={-140} y={-150} width={280} height={26} rx={10} fill={C.neon} />
          {shards.map(([sx, sy, i]) => {
            const tw = Math.sin(frame / 6 + i) * 0.5 + 0.5;
            // berubah satu per satu (bukan serentak) supaya prosesnya kelihatan
            const ci = Math.max(0, Math.min(1, (content - (i / shards.length) * 0.65) / 0.35));
            const out = 1 - ci;
            const inn = ci < 1 ? ci * 1.15 : 1;
            return (
              <g key={i} transform={`translate(${sx}, ${sy})`}>
                {ci > 0 && ci < 1 ? <circle r={30 * Math.sin(ci * Math.PI)} fill="#ffd84a" opacity={0.5 * Math.sin(ci * Math.PI)} /> : null}
                {/* sabu: kristal tajam */}
                <polygon points="-22,10 -8,-22 14,-16 24,8 4,22" fill={mix("#ffffff", "#cfe6ff", tw * 0.6)} stroke="#9fc4e8" strokeWidth={2} transform={`scale(${out})`} opacity={out} />
                {/* gula batu (kotak) / tawas (bening tak beraturan) */}
                {i % 3 === 0 ? (
                  <polygon points="-20,14 -14,-18 12,-20 22,4 6,20" fill="rgba(200,230,255,0.55)" stroke="#e8f4ff" strokeWidth={2} transform={`scale(${inn})`} opacity={ci} />
                ) : (
                  <rect x={-18} y={-18} width={36} height={36} rx={5} fill="#fffdf4" stroke="#d9cfb0" strokeWidth={3} transform={`scale(${inn})`} opacity={ci} />
                )}
              </g>
            );
          })}
          {/* kilau plastik */}
          <rect x={-118} y={-110} width={18} height={220} rx={9} fill="#fff" opacity={0.18} />
        </>
      )}
      {/* label */}
      {!empty ? (
        <g transform={`translate(0, -62) scale(1, ${Math.max(0.02, Math.abs(flip))})`}>
          <rect x={-110} y={-40} width={220} height={80} rx={10} fill="#fffef8" stroke="#bbb" strokeWidth={2} />
          <text x={0} y={-14} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={18} fill="#777" letterSpacing={2}>
            BARANG BUKTI
          </text>
          <text x={0} y={26} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={label.length > 9 ? 28 : 36} fill={C.neon}>
            {label}
          </text>
        </g>
      ) : null}
    </g>
  );
};

const Glove: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${r})`}>
    <rect x={0} y={-34} width={260} height={68} rx={30} fill="#1a1a1a" />
    {[-30, -10, 10, 30].map((fy, i) => (
      <rect key={i} x={-70 + Math.abs(fy) * 0.6} y={fy - 9} width={90} height={18} rx={9} fill="#232323" />
    ))}
    <rect x={180} y={-40} width={100} height={80} rx={14} fill="#3a2d22" />
  </g>
);

const EvidenceSwap: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const swap = at(p.beats?.[0], 24);
  const relabel = at(p.beats?.[1], swap + 30);
  const pop = sp(0);
  const content = interpolate(frame, [swap, swap + 22], [0, 1], clamp);
  const handIn = interpolate(frame, [swap - 16, swap - 2], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const handOut = interpolate(frame, [swap + 22, swap + 34], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const handX = 960 - handIn * 330 + handOut * 420;
  const shake = frame >= swap && frame < swap + 22 ? Math.sin(frame * 1.6) * 4 : 0;
  const flipT = interpolate(frame, [relabel - 7, relabel + 7], [0, 1], clamp);
  const flip = Math.cos(flipT * Math.PI);
  const before = p.texts?.before ?? "SABU";
  const after = p.texts?.after ?? "GULA + TAWAS";
  const label = flipT < 0.5 ? before : after;
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Ground y={620} />
      <g transform={`translate(${480 + shake}, 360) scale(${pop * 1.45}) translate(-480,-360)`}>
        <EvidenceBag x={480} y={360} content={content} label={label} flip={flip} frame={frame} />
      </g>
      {handIn > 0 && handOut < 1 ? (
        <g transform="translate(480,440) scale(1.4) translate(-480,-440)">
          <Glove x={handX} y={440} r={-8} />
        </g>
      ) : null}
      {flipT >= 0.5 ? (
        <g transform={`translate(800, 130) scale(${sp(relabel + 2, 9) * 1.6})`}>
          <circle r={50} fill={C.neon} />
          <text x={0} y={22} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={64} fill="#fff">
            !
          </text>
        </g>
      ) : null}
    </svg>
  );
};

const Police: React.FC<{ x: number; y: number; s?: number; bob?: number; hi?: boolean }> = ({ x, y, s = 1, bob = 0, hi = false }) => (
  <g transform={`translate(${x}, ${y + bob}) scale(${s})`}>
    <circle cx={0} cy={-92} r={20} fill="#e0b08a" />
    <rect x={-22} y={-118} width={44} height={14} rx={4} fill="#2b2b2b" />
    <rect x={-26} y={-106} width={52} height={6} rx={3} fill="#1a1a1a" />
    <rect x={-22} y={-70} width={44} height={56} rx={16} fill={hi ? C.neon : "#8a6d4b"} />
    <rect x={-22} y={-40} width={44} height={6} fill="#3a2d22" />
    <rect x={-18} y={-18} width={14} height={18} rx={5} fill="#3a2d22" />
    <rect x={4} y={-18} width={14} height={18} rx={5} fill="#3a2d22" />
  </g>
);

const PoliceLineup: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const n = p.count ?? 17;
  const f0 = at(p.beats?.[0], 6);
  const march = at(p.beats?.[1], f0 + 50);
  const per = Math.max(1, 20 / n);
  const shown = Math.max(0, Math.min(n, Math.floor((frame - f0) / per) + 1));
  const bld = sp(march, 13);
  const walk = interpolate(frame, [march, march + 36], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const walking = frame >= march && frame < march + 36;
  const row1 = Math.ceil(n / 2);
  const place = p.texts?.place ?? "MABES POLRI";
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Ground />
      {bld > 0 ? (
        <g transform={`translate(${interpolate(bld, [0, 1], [300, 0])}, 0)`} opacity={Math.min(1, bld * 1.5)}>
          <rect x={700} y={230} width={190} height={330} fill="#d8d2c4" />
          <polygon points="685,230 795,160 905,230" fill="#5b4a32" />
          {[735, 775, 815, 855].map((cx) => (
            <rect key={cx} x={cx - 11} y={280} width={22} height={280} fill="#efeae0" />
          ))}
          <rect x={700} y={238} width={190} height={34} fill="#3a2d22" />
          <text x={795} y={263} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={22} fill="#fff" letterSpacing={1}>
            {place}
          </text>
        </g>
      ) : null}
      <g transform={`translate(${walk * 70}, 0)`}>
        {Array.from({ length: n }).map((_, i) => {
          if (i >= shown) return null;
          const r2 = i >= row1;
          const col = r2 ? i - row1 : i;
          const x = 40 + col * 64 + (r2 ? 32 : 0);
          const y = r2 ? 560 : 440;
          const a = sp(f0 + i * per, 10);
          const bob = walking ? Math.abs(Math.sin(frame / 3 + i)) * -8 : 0;
          return (
            <g key={i} opacity={Math.min(1, a * 1.4)} transform={`translate(0, ${(1 - a) * 40})`}>
              <Police x={x} y={y} s={r2 ? 1.25 : 1.05} bob={bob} hi={i === 0} />
            </g>
          );
        })}
      </g>
      <text x={330} y={210} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={200} fill={C.white} opacity={shown > 0 ? 1 : 0} style={{ filter: "drop-shadow(0 8px 20px rgba(0,0,0,0.6))" }}>
        {shown}
      </text>
    </svg>
  );
};

const EvidenceMissing: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const showF = at(p.beats?.[0], 10);
  const searchF = at(p.beats?.[1], showF + 25);
  const left = sp(0, 12);
  const right = sp(showF, 11);
  const sweep = interpolate(frame, [searchF, searchF + 40], [0, 1], clamp);
  const mx = 690 + Math.sin(sweep * Math.PI * 2.5) * 90;
  const my = 420 + Math.cos(sweep * Math.PI * 2) * 50;
  const qs = [
    [530, 200, 0],
    [880, 230, 6],
    [860, 110, 12],
  ];
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Ground y={600} />
      <g transform={`translate(250, 400) scale(${left}) translate(-250,-400)`}>
        <EvidenceBag x={250} y={400} content={1} label={p.texts?.label ?? "GULA"} frame={frame} />
      </g>
      <g opacity={right} transform={`translate(700, 400) scale(${0.9 + right * 0.1}) translate(-700,-400)`}>
        <EvidenceBag x={700} y={400} content={0} label="" frame={frame} empty />
        <text x={700} y={470} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={200} fill={C.neon} opacity={0.6 + Math.sin(frame / 5) * 0.3}>
          ?
        </text>
        <text x={700} y={220} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44} fill="#fff" letterSpacing={2}>
          {p.texts?.missing ?? "ASLINYA?"}
        </text>
      </g>
      {sweep > 0 ? (
        <g transform={`translate(${mx}, ${my}) rotate(-30)`}>
          <circle r={62} fill="rgba(159,211,255,0.18)" stroke="#fff" strokeWidth={12} />
          <rect x={-10} y={66} width={20} height={110} rx={10} fill="#fff" />
        </g>
      ) : null}
      {qs.map(([x, y, d], i) => {
        const a = sp(searchF + d + 8, 8);
        if (a <= 0) return null;
        return (
          <text key={i} x={x} y={y - Math.abs(Math.sin(frame / 6 + i)) * 14} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={80 * a} fill="#fff" opacity={0.85}>
            ?
          </text>
        );
      })}
    </svg>
  );
};

const CourtGavel: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const hitF = at(p.beats?.[0], 30);
  const pop = sp(0);
  const raise = interpolate(frame, [hitF - 16, hitF - 4], [0, 1], clamp);
  const down = interpolate(frame, [hitF - 4, hitF], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const ang = frame < hitF ? -10 - raise * 40 + down * 50 : -10 + Math.exp(-(frame - hitF) / 3) * -6;
  const hit = frame >= hitF ? Math.exp(-(frame - hitF) / 5) : 0;
  const ring = frame >= hitF ? (frame - hitF) / 18 : 0;
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <g transform={`translate(480, 520) scale(${pop}) translate(${-480 + hit * Math.sin(frame * 2) * 6}, -520)`}>
        {/* meja hakim */}
        <rect x={90} y={470} width={780} height={130} rx={14} fill="#6b3b22" />
        <rect x={90} y={460} width={780} height={26} rx={10} fill="#8a5232" />
        <rect x={380} y={505} width={200} height={60} rx={8} fill="#c9a46a" />
        <text x={480} y={545} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={26} fill="#3a2010">
          {p.texts?.place ?? "PENGADILAN"}
        </text>
        <EvidenceBag x={250} y={300} s={0.9} content={p.texts?.content === "sabu" ? 0 : 1} label={p.texts?.label ?? "BUKTI"} frame={frame} />
        {/* alas palu */}
        <ellipse cx={640} cy={458} rx={80} ry={16} fill="#4a2814" />
        {ring > 0 && ring < 1 ? <ellipse cx={640} cy={450} rx={80 + ring * 220} ry={16 + ring * 50} fill="none" stroke={C.neon} strokeWidth={8 * (1 - ring)} /> : null}
        {/* palu */}
        <g transform={`translate(760, 300) rotate(${ang})`}>
          <rect x={-200} y={-12} width={200} height={24} rx={10} fill="#8a5232" />
          <rect x={-250} y={-55} width={80} height={110} rx={16} fill="#5a3018" />
          <rect x={-250} y={-55} width={80} height={18} rx={8} fill="#c9a46a" />
          <rect x={-250} y={37} width={80} height={18} rx={8} fill="#c9a46a" />
        </g>
      </g>
    </svg>
  );
};

const HoldPromise: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const crowdF = at(p.beats?.[0], 4);
  const grabF = at(p.beats?.[1], crowdF + 18);
  const bub = sp(0, 12);
  const raise = interpolate(frame, [grabF - 6, grabF + 2], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pull = interpolate(frame, [grabF, grabF + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
  const glow = frame >= grabF + 6 ? 0.5 + Math.sin(frame / 4) * 0.2 : 0;
  const bob = (1 - pull) * Math.sin(frame / 6) * 10;
  const by = 10 + pull * 105 + bob; // atas gelembung: ditarik turun ke genggaman
  const quote = p.texts?.quote ?? "Tidak ada impunitas";
  const people = [
    [100, 1.1, "#f2f2f2"], [195, 1.2, "#6ea8d8"], [290, 1.15, "#e8c3b5"], [385, 1.28, "#f2f2f2"],
    [480, 1.6, C.neon], [575, 1.28, "#d8b26e"], [670, 1.15, "#f2f2f2"], [765, 1.2, "#6ea8d8"], [860, 1.1, "#e8c3b5"],
  ] as const;
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Ground y={600} />
      {/* gelembung omongan */}
      <g transform={`translate(480, ${by}) scale(${bub}) translate(-480, 0)`}>
        {glow > 0 ? <rect x={150} y={-14} width={660} height={148} rx={44} fill="none" stroke={C.neon} strokeWidth={10} opacity={glow} /> : null}
        <rect x={160} y={0} width={640} height={120} rx={36} fill="#fffef8" />
        <polygon points="600,118 640,118 660,160" fill="#fffef8" />
        <text x={480} y={42} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={22} fill="#888" letterSpacing={2}>
          {p.texts?.who ?? "KATA POLRI"}
        </text>
        <text x={480} y={92} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={quote.length > 18 ? 46 : 54} fill="#111">
          “{quote}”
        </text>
      </g>
      {people.map(([x, s, col], i) => {
        const a = sp(crowdF + Math.abs(i - 4) * 2, 10);
        if (a <= 0) return null;
        const me = i === 4;
        const reach = me ? 1 : 0.75;
        const up = raise * (me ? 1 : 0.8 + (i % 2) * 0.1);
        const sh = 580 - 62 * s;
        const handY = sh - (40 + up * (me ? 120 : 110)) * s * reach;
        return (
          <g key={i} opacity={Math.min(1, a * 1.4)} transform={`translate(0, ${(1 - a) * 50})`}>
            {[-1, 1].map((d) => (
              <g key={d}>
                <line x1={x + d * 18 * s} y1={sh} x2={x + d * (26 + up * 8) * s} y2={handY} stroke="#e0b08a" strokeWidth={11 * s} strokeLinecap="round" />
                <circle cx={x + d * (26 + up * 8) * s} cy={handY} r={9 * s} fill="#e0b08a" />
              </g>
            ))}
            <Person x={x} y={580} s={s} color={col} />
            {me ? (
              <g>
                <rect x={x - 52} y={580 - 150 * s - 44} width={104} height={40} rx={12} fill={C.neon} />
                <text x={x} y={580 - 150 * s - 15} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={26} fill="#fff">
                  {p.texts?.me ?? "SAYA"}
                </text>
              </g>
            ) : null}
          </g>
        );
      })}
      <text x={480} y={635} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill="#fff" letterSpacing={6} opacity={sp(crowdF + 10, 12)}>
        {p.texts?.crowd ?? "MASYARAKAT"}
      </text>
    </svg>
  );
};

// pita teks di bawah adegan (berganti sesuai `tags`)
const Tags: React.FC<{ p: AnimProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tags = p.tags ?? [];
  let cur = -1;
  tags.forEach((t, i) => {
    if (frame >= Math.round((t.at - p.start) * fps)) cur = i;
  });
  if (cur < 0) return null;
  const f0 = Math.round((tags[cur].at - p.start) * fps);
  const a = spring({ frame: frame - f0, fps, config: { damping: 11, stiffness: 180 } });
  return (
    <div style={p.compact ? { position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", justifyContent: "center" } : { display: "flex", justifyContent: "center", marginTop: 18, height: 110 }}>
      <div
        style={{
          background: C.neon,
          color: "#fff",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 78,
          lineHeight: 1,
          padding: "16px 40px",
          borderRadius: 22,
          textShadow: SHADOW,
          whiteSpace: "nowrap",
          transform: `scale(${interpolate(a, [0, 1], [0.5, 1])})`,
          opacity: Math.min(1, a * 1.5),
          boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
        }}
      >
        {tags[cur].text}
      </div>
    </div>
  );
};


// ---------- gaji vs harta: batang gaji kecil, batang harta tumbuh jauh melewati garis gaji ----------
const MoneyBag: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`}>
    <path d="M-18,-58 L18,-58 L10,-40 L-10,-40 Z" fill="#c9a46a" />
    <ellipse cx={0} cy={0} rx={48} ry={44} fill="#e0bf7a" />
    <rect x={-22} y={-46} width={44} height={10} rx={5} fill="#8a5232" />
    <text x={0} y={16} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={40} fill="#5a3018">
      Rp
    </text>
  </g>
);

const WealthVsSalary: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const gajiF = at(p.beats?.[0], 6);
  const hartaF = at(p.beats?.[1], gajiF + 30);
  const base = 560;
  const gajiH = 120 * sp(gajiF, 14);
  const grow = interpolate(frame, [hartaF, hartaF + 36], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const hartaH = 120 + grow * 330 + (grow >= 1 ? Math.sin(frame / 8) * 4 : 0);
  const showH = sp(hartaF - 4, 12);
  const line = sp(gajiF + 8, 14);
  const mult = p.texts?.mult;
  const multA = sp(hartaF + 30, 10);
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <rect x={120} y={base} width={720} height={8} rx={4} fill="rgba(255,255,255,0.5)" />
      {/* garis batas gaji */}
      <line x1={120} x2={120 + 720 * line} y1={base - 120} y2={base - 120} stroke="#fff" strokeWidth={5} strokeDasharray="18 12" opacity={0.75} />
      {/* batang gaji */}
      <rect x={220} y={base - gajiH} width={180} height={gajiH} rx={12} fill="#e9e2d4" />
      <text x={310} y={base + 56} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#fff">
        {p.texts?.left ?? "GAJI SETAHUN"}
      </text>
      {/* batang harta */}
      <g opacity={showH}>
        <rect x={560} y={base - hartaH} width={180} height={hartaH} rx={12} fill={C.neon} />
        <rect x={560} y={base - 120} width={180} height={120} rx={12} fill="rgba(0,0,0,0.25)" />
        <MoneyBag x={650} y={base - hartaH - 52} s={0.9 + grow * 0.25} />
        <text x={650} y={base + 56} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#fff">
          {p.texts?.right ?? "KENAIKAN HARTA"}
        </text>
      </g>
      {/* panah naik */}
      {grow > 0 ? (
        <g opacity={grow} transform={`translate(800, ${base - 120 - grow * 220})`}>
          <path d="M0,-40 L30,0 L12,0 L12,60 L-12,60 L-12,0 L-30,0 Z" fill="#fff" />
        </g>
      ) : null}
      {mult && multA > 0 ? (
        <text x={470} y={200} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={120 * multA} fill="#fff" style={{ filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.6))" }}>
          {mult}
        </text>
      ) : null}
    </svg>
  );
};

// ---------- UU ada tapi pintunya tidak dipasang: harta lewat bebas ----------
const DoorMissing: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const adaF = at(p.beats?.[0], 6);
  const missF = at(p.beats?.[1], adaF + 30);
  const build = sp(adaF - 6, 13);
  // daun pintu datang lalu jatuh/lenyap saat "nggak dipasang"
  const doorIn = sp(adaF + 6, 12);
  const fall = interpolate(frame, [missF, missF + 14], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const gone = fall >= 1;
  const dash = sp(missF + 10, 12);
  const pass = interpolate(frame, [missF + 18, missF + 70], [0, 1], clamp);
  const dx = 480;
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      <Ground y={580} />
      <g transform={`translate(480, 580) scale(${build}) translate(-480, -580)`}>
        {/* gedung */}
        <rect x={150} y={170} width={660} height={410} rx={10} fill={WALL} />
        <path d="M120,180 L480,60 L840,180 Z" fill={ROOF} />
        <rect x={190} y={190} width={580} height={56} rx={8} fill={C.neon} />
        <text x={480} y={230} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={34} fill="#fff" letterSpacing={1}>
          {p.texts?.law ?? "UU PERAMPASAN ASET"}
        </text>
        {[200, 680].map((x) => (
          <rect key={x} x={x} y={300} width={80} height={110} rx={6} fill={GLASS} stroke={WALL_DARK} strokeWidth={6} />
        ))}
        {/* kusen pintu */}
        <rect x={dx - 100} y={290} width={200} height={290} fill={WALL_DARK} />
        <rect x={dx - 100} y={290} width={200} height={290} fill="none" stroke="#6b3b22" strokeWidth={14} />
      </g>
      {/* daun pintu */}
      {!gone ? (
        <g opacity={doorIn * (1 - fall)} transform={`translate(${dx + 260 * (1 - doorIn) + fall * 60}, ${300 + fall * 180}) rotate(${fall * 70})`}>
          <rect x={-92} y={0} width={184} height={276} rx={6} fill="#8a5232" />
          <circle cx={60} cy={140} r={10} fill="#e0bf7a" />
        </g>
      ) : null}
      {/* bekas pintu: garis putus + label */}
      {dash > 0 ? (
        <g opacity={dash}>
          <rect x={dx - 90} y={298} width={180} height={276} rx={6} fill="none" stroke={C.neon} strokeWidth={6} strokeDasharray="16 12" />
          <rect x={dx - 135} y={388} width={270} height={46} rx={10} fill={C.neon} />
          <text x={dx} y={420} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={30} fill="#fff" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.8))" }}>
            {p.texts?.missing ?? "HARTA TAK WAJAR"}
          </text>
        </g>
      ) : null}
      {/* kantong uang lewat bebas */}
      {pass > 0
        ? [0, 0.3, 0.6].map((d, i) => {
            const t = Math.max(0, Math.min(1, (pass - d) / 0.5));
            if (t <= 0 || t >= 1) return null;
            return <MoneyBag key={i} x={dx - 40 + t * 520} y={520 - Math.abs(Math.sin(t * Math.PI * 3)) * 30} s={0.8} />;
          })
        : null}
    </svg>
  );
};

// ---------- angka turun: batang tinggi (from) lalu batang pendek (to) + panah turun ----------
const NumberDrop: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const fromF = at(p.beats?.[0], 6);
  const toF = at(p.beats?.[1], fromF + 40);
  const base = 540;
  const fromV = parseFloat((p.texts?.from ?? "5,3").replace(",", ".")) || 1;
  const toV = parseFloat((p.texts?.to ?? "0,5").replace(",", ".")) || 0;
  const maxH = 330;
  const toH = Math.max(18, (maxH * toV) / fromV);
  const a = sp(fromF - 4, 14);
  const b = interpolate(frame, [toF, toF + 18], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const dim = interpolate(b, [0, 1], [1, 0.45]);
  const arrow = sp(toF - 6, 12);
  const big = sp(toF + 4, 10);
  const unit = p.texts?.unit;
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      {unit ? (
        <text x={480} y={70} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={44} fill="#fff" letterSpacing={2} opacity={sp(0, 14)}>
          {unit}
        </text>
      ) : null}
      <rect x={110} y={base} width={740} height={8} rx={4} fill="rgba(255,255,255,0.5)" />
      {/* batang awal */}
      <g opacity={dim}>
        <rect x={190} y={base - maxH * a} width={200} height={maxH * a} rx={12} fill="#e9e2d4" />
        <text x={290} y={base - maxH * a - 22} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={84} fill="#fff" opacity={a}>
          {p.texts?.from ?? "5,3"}
        </text>
      </g>
      <text x={290} y={base + 56} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={36} fill="#fff" opacity={a}>
        {p.texts?.fromLabel ?? "2025"}
      </text>
      {/* panah turun */}
      {arrow > 0 ? (
        <g opacity={arrow} transform={`translate(480, ${200 + arrow * 60})`}>
          <path d="M-14,-70 L14,-70 L14,0 L36,0 L0,50 L-36,0 L-14,0 Z" fill={C.neon} />
        </g>
      ) : null}
      {/* batang akhir */}
      <g opacity={b}>
        <rect x={570} y={base - toH * b} width={200} height={toH * b} rx={10} fill={C.neon} />
        <text x={670} y={base - toH - 30} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={84 + 50 * big} fill="#fff" style={{ filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.6))" }}>
          {p.texts?.to ?? "0,5"}
        </text>
        <text x={670} y={base + 56} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={36} fill="#fff">
          {p.texts?.toLabel ?? "DES 2026"}
        </text>
      </g>
    </svg>
  );
};

// ---------- dapur disiapkan: kompor menyala, papan menu, lalu daftar cek dicentang ----------
const KitchenPrep: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const fireF = at(p.beats?.[0], 20);
  const menuF = at(p.beats?.[1], fireF + 20);
  const checks = (p.texts?.checks ?? "Stok beras,Sanitasi,Jadwal masak").split(",").map((x) => x.trim());
  const checkF = checks.map((_, i) => at(p.beats?.[2 + i], menuF + 30 + i * 20));
  const build = sp(0, 14);
  const fire = sp(fireF, 10);
  const menu = sp(menuF, 12);
  const listIn = sp(Math.min(...checkF) - 12, 14);
  const steam = frame > fireF + 10;
  return (
    <div style={{ position: "relative", width: ANIM_W, height: ANIM_H }}>
      <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <g opacity={build} transform={`translate(0, ${(1 - build) * 60})`}>
          {/* meja dapur */}
          <rect x={40} y={430} width={500} height={34} rx={8} fill="#c9a46a" />
          <rect x={60} y={464} width={460} height={130} rx={8} fill="#8a5232" />
          {/* kompor */}
          <rect x={110} y={400} width={360} height={36} rx={8} fill="#2b2b2b" />
          {[200, 380].map((x) => (
            <ellipse key={x} cx={x} cy={404} rx={56} ry={10} fill="#555" />
          ))}
          {fire > 0 ? [200, 380].map((x, i) => <Flame key={x} x={x} y={404} s={0.5 * fire} seed={i + 1} frame={frame} />) : null}
          {/* panci */}
          <rect x={140} y={300} width={120} height={92} rx={14} fill="#c0c6cc" />
          <rect x={128} y={292} width={144} height={16} rx={8} fill="#9aa3ab" />
          <rect x={330} y={322} width={100} height={70} rx={12} fill="#c0c6cc" />
          <rect x={320} y={314} width={120} height={14} rx={7} fill="#9aa3ab" />
          {steam
            ? [170, 230, 360, 400].map((x, i) => {
                const t = ((frame - fireF + i * 9) % 40) / 40;
                return <circle key={x} cx={x + Math.sin(t * 6 + i) * 10} cy={280 - t * 120} r={12 + t * 18} fill="rgba(255,255,255,0.35)" opacity={1 - t} />;
              })
            : null}
        </g>
        {/* papan menu */}
        {menu > 0 ? (
          <g opacity={menu} transform={`translate(290, ${150}) scale(${menu}) translate(-290, -150)`}>
            <rect x={150} y={60} width={280} height={180} rx={14} fill="#1f2a24" stroke="#c9a46a" strokeWidth={8} />
            <text x={290} y={108} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={32} fill="#fff">
              {p.texts?.menu ?? "MENU HARI INI"}
            </text>
            {[140, 175, 210].map((y, i) => (
              <rect key={y} x={180} y={y - 10} width={[200, 170, 190][i]} height={12} rx={6} fill="rgba(255,255,255,0.55)" />
            ))}
          </g>
        ) : null}
      </svg>
      {/* daftar cek */}
      <div
        style={{
          position: "absolute",
          left: 580,
          top: 150,
          width: 360,
          opacity: listIn,
          transform: `translateX(${(1 - listIn) * 80}px)`,
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        {checks.map((c, i) => {
          const a = sp(checkF[i], 10);
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                background: "#1c1c1c",
                border: `4px solid ${a > 0.5 ? C.neon : "rgba(255,255,255,0.3)"}`,
                borderRadius: 20,
                padding: "16px 20px",
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  flexShrink: 0,
                  borderRadius: 14,
                  background: a > 0 ? C.neon : "transparent",
                  border: `4px solid ${C.neon}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${0.6 + 0.4 * Math.min(1, a + 0.0001)})`,
                }}
              >
                {a > 0 ? <Icon name="Check" size={40} color="#fff" /> : null}
              </div>
              <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#fff", lineHeight: 1.05, textShadow: SHADOW }}>{c}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------- dermaga dibangun di teluk: patok pertama dipukul, kapal sandar, pekerja lokal muncul ----------
const HarborBuild: React.FC<{ p: AnimProps }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const stakeF = at(p.beats?.[0], 30);
  const shipF = at(p.beats?.[1], stakeF + 60);
  const workF = at(p.beats?.[2], shipF + 30);
  const sea = 430;
  const build = interpolate(frame, [0, Math.max(10, stakeF - 6)], [0.25, 0.55], clamp);
  const rest = interpolate(frame, [stakeF + 10, shipF], [0.55, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const deckW = 560 * (frame < stakeF + 10 ? build : rest);
  // palu memukul patok
  const hit = frame >= stakeF - 8 && frame < stakeF + 10;
  const ham = hit ? interpolate(frame, [stakeF - 8, stakeF, stakeF + 10], [-50, 10, -30], clamp) : -40;
  const sink = interpolate(frame, [stakeF, stakeF + 4], [0, 26], clamp);
  const ring = interpolate(frame, [stakeF, stakeF + 18], [0, 1], clamp);
  const shipX = interpolate(frame, [shipF - 40, shipF], [1100, 640], { ...clamp, easing: Easing.out(Easing.cubic) });
  const bob = Math.sin(frame / 10) * 4;
  const workers = [0, 1, 2].map((i) => sp(workF + i * 6, 11));
  return (
    <svg width={ANIM_W} height={ANIM_H} viewBox={`0 0 ${ANIM_W} ${ANIM_H}`} style={{ overflow: "visible" }}>
      {/* daratan + laut */}
      <path d={`M0,${sea - 40} L260,${sea - 40} L300,${sea} L0,${sea} Z`} fill="#c9a46a" />
      <rect x={0} y={sea} width={ANIM_W} height={ANIM_H - sea + 40} fill="#1f4e6b" />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${((i * 260 + frame * 2) % 1100) - 120},${sea + 50 + i * 40} q30,-14 60,0 t60,0`} stroke="rgba(255,255,255,0.35)" strokeWidth={5} fill="none" />
      ))}
      {/* dermaga tumbuh */}
      <rect x={240} y={sea - 46} width={deckW} height={22} rx={4} fill="#8a5232" />
      {Array.from({ length: Math.max(1, Math.floor(deckW / 70)) }).map((_, i) => (
        <rect key={i} x={262 + i * 70} y={sea - 26} width={14} height={90} fill="#5e3820" />
      ))}
      {/* patok pertama + palu */}
      <g transform={`translate(${240 + Math.min(deckW, 300)}, ${sea - 46})`}>
        <rect x={-10} y={-70 + sink} width={20} height={96} fill={C.neon} />
        {ring > 0 && ring < 1 ? <ellipse cx={0} cy={-20} rx={40 + ring * 90} ry={(40 + ring * 90) * 0.35} fill="none" stroke="#fff" strokeWidth={5} opacity={1 - ring} /> : null}
        {frame < stakeF + 24 ? (
          <g transform={`translate(0, ${-110 + sink}) rotate(${ham})`}>
            <rect x={-6} y={-10} width={12} height={90} fill="#c9a46a" transform="rotate(90) translate(-10,-80)" />
            <rect x={-34} y={-24} width={68} height={40} rx={6} fill="#555" />
          </g>
        ) : null}
      </g>
      {/* kapal sandar */}
      <g transform={`translate(${shipX}, ${sea - 30 + bob})`}>
        <path d="M-40,0 L300,0 L260,70 L0,70 Z" fill="#e9e2d4" />
        <rect x={40} y={-70} width={150} height={70} rx={6} fill="#f2f2f2" />
        {[60, 110, 160].map((x) => (
          <rect key={x} x={x} y={-56} width={28} height={24} rx={4} fill={GLASS} />
        ))}
        <rect x={130} y={-120} width={22} height={50} fill={C.neon} />
        <rect x={-40} y={20} width={340} height={10} fill={C.neon} />
      </g>
      {/* pekerja lokal di dermaga */}
      {workers.map((a, i) =>
        a > 0 ? (
          <g key={i} opacity={a} transform={`translate(${300 + i * 80}, ${sea - 46 + (1 - a) * 40}) scale(0.8)`}>
            <Human x={0} y={0} s={0.9} shirt={i === 1 ? C.neon : "#2f4a6d"} hat="helmet" vest frame={frame} seed={i} armR={i === 1 ? 140 + Math.sin(frame / 4) * 15 : 10} />
          </g>
        ) : null,
      )}
    </svg>
  );
};

export const animHeight = (p: { tags?: unknown[]; compact?: boolean; scene?: string }) =>
  (p.scene && TALL_SCENES.has(p.scene) ? TALL_H : ANIM_H) + (p.tags?.length && !p.compact ? 128 : 0);

export const AnimBody: React.FC<{ p: AnimProps }> = ({ p }) => {
  const s = (() => {
    switch (p.scene) {
      case "house-fire-rebuild":
        return <HouseFireRebuild p={p} />;
      case "school-repair":
        return <SchoolRepair p={p} />;
      case "budget-stamp":
        return <BudgetStamp p={p} />;
      case "calendar":
        return <Calendar p={p} />;
      case "truck-delivery":
        return <TruckDelivery p={p} />;
      case "factory":
        return <Factory p={p} />;
      case "house-wait":
        return <HouseWait p={p} />;
      case "evidence-swap":
        return <EvidenceSwap p={p} />;
      case "police-lineup":
        return <PoliceLineup p={p} />;
      case "evidence-missing":
        return <EvidenceMissing p={p} />;
      case "court-gavel":
        return <CourtGavel p={p} />;
      case "hold-promise":
        return <HoldPromise p={p} />;
      case "wealth-vs-salary":
        return <WealthVsSalary p={p} />;
      case "door-missing":
        return <DoorMissing p={p} />;
      case "number-drop":
        return <NumberDrop p={p} />;
      case "kitchen-prep":
        return <KitchenPrep p={p} />;
      case "harbor-build":
        return <HarborBuild p={p} />;
      default: {
        const S2 = SCENES2[p.scene as keyof typeof SCENES2] ?? SCENES3[p.scene as keyof typeof SCENES3];
        return S2 ? <S2 p={p} /> : null;
      }
    }
  })();
  return (
    <div style={{ width: ANIM_W, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ width: ANIM_W, height: TALL_SCENES.has(p.scene) ? TALL_H : ANIM_H, position: "relative" }}>
        {s}
        {p.tags?.length && p.compact ? <Tags p={p} /> : null}
      </div>
      {p.tags?.length && !p.compact ? <Tags p={p} /> : null}
    </div>
  );
};

