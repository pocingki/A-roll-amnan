import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT } from "../theme";

// Adegan ilustrasi berkarakter (kanvas 960 x 640, sama dengan anim.tsx).
// Karakter `Human`: kepala, rambut/topi, badan, lengan 2 ruas, kaki — bisa berjalan, melambai, duduk.
// Semua gerak memakai fungsi kontinu (sin/easing/spring) supaya mulus.

const W = 960;
const H = 640;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

type P = { start: number; end: number; beats?: number[]; texts?: Record<string, string>; count?: number };

const useT = (start: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = (sec: number | undefined, fallback: number) => (sec === undefined ? fallback : Math.round((sec - start) * fps));
  const sp = (f0: number, damping = 13, stiffness = 140) => spring({ frame: frame - f0, fps, config: { damping, stiffness } });
  return { frame, fps, at, sp };
};

const rad = (d: number) => (d * Math.PI) / 180;
const end = (x: number, y: number, a: number, L: number, dir = 1): [number, number] => [x + Math.sin(rad(a)) * L * dir, y + Math.cos(rad(a)) * L];

// ---------------- karakter ----------------
export type HumanProps = {
  x: number;
  y: number; // posisi telapak kaki
  s?: number;
  skin?: string;
  shirt?: string;
  pants?: string;
  hair?: string;
  hat?: "none" | "helmet" | "helmetWhite" | "hijab" | "peci" | "cap" | "fisher";
  walk?: number; // fase langkah (radian); undefined = berdiri
  armL?: number; // derajat, 0 = turun, + = terangkat ke samping
  armR?: number;
  vest?: boolean;
  tie?: boolean;
  seated?: boolean;
  frame?: number;
  seed?: number;
  hatDrop?: number; // 0..1 helm jatuh ke kepala
  holding?: "wrench" | "plan" | "none";
  glasses?: boolean;
};

export const Human: React.FC<HumanProps> = ({
  x,
  y,
  s = 1,
  skin = "#e0b08a",
  shirt = "#f2f2f2",
  pants = "#2b3440",
  hair = "#2a1d17",
  hat = "none",
  walk,
  armL = 8,
  armR = 8,
  vest,
  tie,
  seated,
  frame = 0,
  seed = 0,
  hatDrop = 1,
  holding = "none",
  glasses,
}) => {
  const walking = walk !== undefined;
  const sw = walking ? Math.sin(walk!) : 0;
  const bob = walking ? -Math.abs(Math.cos(walk!)) * 5 : Math.sin((frame + seed * 17) / 26) * 1.5;
  const legA = walking ? sw * 26 : 3;
  const aL = armL + (walking ? -sw * 18 : 0);
  const aR = armR + (walking ? sw * 18 : 0);
  const blink = (frame + seed * 23) % 110 < 4 ? 0.15 : 1;
  const hipY = -78;
  const limb = 15;
  const leg = (a: number, side: number) => {
    const hx = side * 11;
    const [kx, ky] = seated ? [hx + 34, hipY + 4] : end(hx, hipY, a, 40);
    const [fx, fy] = seated ? [hx + 34, hipY + 44] : end(kx, ky, a * 0.6 - (walking ? Math.max(0, -Math.cos(walk! + (side > 0 ? Math.PI : 0))) * 14 : 0), 38);
    return (
      <g key={side}>
        <polyline points={`${hx},${hipY} ${kx},${ky} ${fx},${fy}`} fill="none" stroke={pants} strokeWidth={limb + 2} strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={fx + 6} cy={fy + 4} rx={13} ry={6} fill="#1d1d1d" />
      </g>
    );
  };
  const arm = (a: number, side: number) => {
    const sx = side * 25;
    const sy = -138;
    const [ex, ey] = end(sx, sy, a, 32, side);
    const [hx, hy] = end(ex, ey, a * 1.2 + 6, 30, side);
    return (
      <g key={`a${side}`}>
        <polyline points={`${sx},${sy} ${ex},${ey} ${hx},${hy}`} fill="none" stroke={shirt} strokeWidth={limb} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={hx} cy={hy} r={8} fill={skin} />
        {holding === "wrench" && side > 0 ? <rect x={hx - 3} y={hy - 30} width={6} height={30} rx={3} fill="#9aa3ab" /> : null}
        {holding === "plan" && side < 0 ? <rect x={hx - 26} y={hy - 18} width={30} height={22} rx={3} fill="#5aa0e0" stroke="#fff" strokeWidth={2} /> : null}
      </g>
    );
  };
  const hatY = -30 * (1 - hatDrop) * 6;
  return (
    <g transform={`translate(${x}, ${y + bob}) scale(${s})`}>
      {!seated ? <ellipse cx={0} cy={-bob / s} rx={34} ry={7} fill="rgba(0,0,0,0.22)" /> : null}
      {leg(legA, -1)}
      {leg(-legA, 1)}
      {/* badan */}
      <rect x={-27} y={-152} width={54} height={80} rx={22} fill={shirt} />
      <rect x={-27} y={-100} width={54} height={28} rx={12} fill="rgba(0,0,0,0.08)" />
      {vest ? (
        <g>
          <path d="M-27,-140 L-8,-150 L-8,-74 L-27,-80 Z M27,-140 L8,-150 L8,-74 L27,-80 Z" fill="#ff8a1f" />
          <rect x={-27} y={-112} width={19} height={6} fill="#e8f0f0" />
          <rect x={8} y={-112} width={19} height={6} fill="#e8f0f0" />
        </g>
      ) : null}
      {tie ? <path d="M-5,-150 L5,-150 L8,-112 L0,-102 L-8,-112 Z" fill={C.neon} /> : null}
      {arm(aL, -1)}
      {arm(aR, 1)}
      {/* kepala */}
      <rect x={-8} y={-160} width={16} height={12} fill={skin} />
      {hat === "hijab" ? <circle cx={0} cy={-180} r={34} fill={hair} /> : null}
      <circle cx={0} cy={-180} r={hat === "hijab" ? 23 : 27} fill={skin} />
      {hat !== "hijab" ? <path d="M-28,-182 A28,28 0 0 1 28,-182 Q16,-196 0,-192 Q-18,-190 -28,-182 Z" fill={hair} /> : null}
      <ellipse cx={-9} cy={-178} rx={3.4} ry={3.4 * blink} fill="#222" />
      <ellipse cx={9} cy={-178} rx={3.4} ry={3.4 * blink} fill="#222" />
      {glasses ? (
        <g fill="none" stroke="#222" strokeWidth={2.5}>
          <circle cx={-10} cy={-178} r={8} />
          <circle cx={10} cy={-178} r={8} />
          <line x1={-2} y1={-178} x2={2} y2={-178} />
        </g>
      ) : null}
      <circle cx={-15} cy={-168} r={5} fill="#ff8f8f" opacity={0.35} />
      <circle cx={15} cy={-168} r={5} fill="#ff8f8f" opacity={0.35} />
      <path d="M-8,-166 Q0,-159 8,-166" stroke="#7a3b2a" strokeWidth={3} fill="none" strokeLinecap="round" />
      <g transform={`translate(0, ${hatY})`} opacity={hatDrop > 0 ? 1 : 0}>
        {hat === "helmet" || hat === "helmetWhite" ? (
          <g>
            <path d="M-30,-186 A30,28 0 0 1 30,-186 Z" fill={hat === "helmet" ? "#ffc928" : "#f4f4f4"} />
            <rect x={-36} y={-190} width={72} height={9} rx={4} fill={hat === "helmet" ? "#e0a800" : "#d9d9d9"} />
            <rect x={-4} y={-213} width={8} height={24} rx={4} fill={hat === "helmet" ? "#e0a800" : "#d9d9d9"} />
          </g>
        ) : hat === "peci" ? (
          <rect x={-24} y={-212} width={48} height={22} rx={4} fill="#1d1d1d" />
        ) : hat === "cap" ? (
          <g>
            <path d="M-28,-188 A28,24 0 0 1 28,-188 Z" fill={C.neon} />
            <rect x={6} y={-192} width={38} height={8} rx={4} fill={C.neon} />
          </g>
        ) : hat === "fisher" ? (
          <g>
            <ellipse cx={0} cy={-192} rx={44} ry={9} fill="#c9a46a" />
            <path d="M-24,-192 Q0,-226 24,-192 Z" fill="#d8b77e" />
          </g>
        ) : null}
      </g>
    </g>
  );
};

const Ground: React.FC<{ y?: number }> = ({ y = 560 }) => <rect x={-40} y={y} width={W + 80} height={8} rx={4} fill="rgba(255,255,255,0.35)" />;

export const Label: React.FC<{ x: number; y: number; text: string; a?: number; size?: number; dark?: boolean }> = ({ x, y, text, a = 1, size = 30, dark }) => {
  const w = Math.max(80, text.length * size * 0.62 + 34);
  return (
    <g opacity={a} transform={`translate(${x}, ${y}) scale(${0.6 + 0.4 * a})`}>
      <rect x={-w / 2} y={-size * 0.95} width={w} height={size * 1.45} rx={10} fill={dark ? "#141414" : C.neon} />
      <text x={0} y={size * 0.18} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={size} fill="#fff">
        {text}
      </text>
    </g>
  );
};

export const Heart: React.FC<{ x: number; y: number; s?: number; o?: number }> = ({ x, y, s = 1, o = 1 }) => (
  <path transform={`translate(${x},${y}) scale(${s})`} opacity={o} d="M0,8 C-14,-4 -12,-18 0,-10 C12,-18 14,-4 0,8 Z" fill={C.neon} />
);

const Steam: React.FC<{ x: number; y: number; frame: number }> = ({ x, y, frame }) => (
  <>
    {[0, 1, 2].map((i) => {
      const t = ((frame + i * 12) % 36) / 36;
      return <circle key={i} cx={x + Math.sin(t * 6 + i) * 6} cy={y - t * 50} r={5 + t * 8} fill="rgba(255,255,255,0.4)" opacity={1 - t} />;
    })}
  </>
);

// Adegan layar penuh memakai kanvas TINGGI 960 x 1100 (karakter besar, komposisi vertikal).
export const TALL_H = 1100;
const G = 1010; // garis tanah adegan tinggi
const TallSvg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={W} height={TALL_H} viewBox={`0 0 ${W} ${TALL_H}`} style={{ overflow: "visible" }}>
    {children}
  </svg>
);
const fitFs = (text: string, maxW: number, max: number) => Math.min(max, maxW / (Math.max(1, text.length) * 0.64));

// ---------------- 1. TV berita: angka besar di layar, penonton bertanya ----------------
export const TvNews: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const showF = at(p.beats?.[0], 8);
  const qF = at(p.beats?.[1], showF + 30);
  const tv = sp(0, 14);
  const head = sp(showF, 10);
  const q = sp(qF, 10);
  const headline = p.texts?.headline ?? "RP385 TRILIUN";
  const ticker = (p.texts?.ticker ?? "BERITA UTAMA") + "   •   ";
  const tick = (frame * 5) % 700;
  return (
    <TallSvg>
      <rect x={-40} y={G} width={W + 80} height={10} rx={5} fill="rgba(255,255,255,0.35)" />
      <g opacity={tv} transform={`translate(480, 330) scale(${0.85 + 0.15 * tv}) translate(-480, -330)`}>
        <rect x={60} y={80} width={840} height={500} rx={30} fill="#1b1b1b" />
        <svg x={86} y={106} width={788} height={420}>
          <rect width={788} height={420} fill="#0f1a24" />
          <rect x={0} y={0} width={788} height={420} fill="url(#tvGlow)" />
          <rect x={0} y={340} width={788} height={80} fill={C.neon} />
          <text x={40 - tick} y={394} fontFamily={FONT} fontWeight={800} fontSize={40} fill="#fff">
            {ticker.repeat(6)}
          </text>
          <text x={394} y={215} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={fitFs(headline, 700, 120) * (0.7 + 0.3 * head)} fill="#fff" opacity={head}>
            {headline}
          </text>
          <rect x={28} y={28} width={120} height={44} rx={8} fill={C.neon} opacity={frame % 30 < 18 ? 1 : 0.45} />
          <text x={88} y={60} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill="#fff">
            LIVE
          </text>
        </svg>
        <rect x={430} y={580} width={100} height={46} fill="#2b2b2b" />
        <rect x={330} y={622} width={300} height={18} rx={9} fill="#2b2b2b" />
      </g>
      <Human x={230} y={G} s={1.75} shirt="#2f4a6d" hat="peci" frame={frame} seed={1} armR={interpolate(head, [0, 1], [8, 128])} />
      <Human x={730} y={G} s={1.75} shirt={C.neon} hat="hijab" hair="#3b2b4a" frame={frame} seed={2} armL={interpolate(q, [0, 1], [8, 160])} />
      {q > 0 ? (
        <g opacity={q} transform={`translate(860, ${690 + Math.sin(frame / 8) * 8}) scale(${q})`}>
          <circle r={58} fill="#fff" />
          <text y={30} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={88} fill={C.neon}>
            ?
          </text>
        </g>
      ) : null}
    </TallSvg>
  );
};

// ---------------- 2. keluarga di meja makan: piring kosong → makanan datang → senang ----------------
export const FamilyTable: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const foodF = at(p.beats?.[0], 40);
  const joyF = at(p.beats?.[1], foodF + 20);
  const joy = sp(joyF, 12);
  const seatY = 930;
  const tableY = 760;
  const people = [
    { x: 190, s: 1.65, shirt: "#2f4a6d", hat: "peci" as const, hair: "#2a1d17" },
    { x: 480, s: 1.25, shirt: "#e9c46a", hat: "none" as const, hair: "#2a1d17" },
    { x: 770, s: 1.65, shirt: C.neon, hat: "hijab" as const, hair: "#5a3e2b" },
  ];
  return (
    <TallSvg>
      <line x1={480} y1={0} x2={480} y2={150} stroke="#555" strokeWidth={5} />
      <path d="M390,215 L570,215 L530,150 L430,150 Z" fill="#e0b040" />
      <ellipse cx={480} cy={218} rx={90} ry={14} fill="rgba(255,220,140,0.6)" />
      <path d="M390,218 L120,760 L840,760 L570,218 Z" fill="rgba(255,220,140,0.07)" />
      {people.map((m, i) => {
        const wave = Math.sin((frame + i * 7) / 5) * 10 * joy;
        return (
          <Human key={i} x={m.x} y={seatY} s={m.s} shirt={m.shirt} hat={m.hat} hair={m.hair} seated frame={frame} seed={i}
            armL={interpolate(joy, [0, 1], [22, 150]) + wave} armR={interpolate(joy, [0, 1], [22, 150]) - wave} />
        );
      })}
      <rect x={40} y={tableY + 14} width={880} height={44} rx={10} fill="#a8703f" />
      <rect x={30} y={tableY} width={900} height={28} rx={10} fill="#f2ede4" />
      <rect x={100} y={tableY + 58} width={34} height={200} fill="#8a5232" />
      <rect x={826} y={tableY + 58} width={34} height={200} fill="#8a5232" />
      {people.map((m, i) => {
        const f = sp(foodF + i * 4, 11);
        const py = tableY + 4;
        const bubbleY = seatY - 215 * m.s - 70;
        return (
          <g key={`p${i}`}>
            <ellipse cx={m.x} cy={py} rx={95} ry={22} fill="#fff" stroke="#d6d0c4" strokeWidth={4} />
            {f > 0 ? (
              <g transform={`translate(${m.x}, ${py}) scale(${1.6 * f})`}>
                <ellipse cx={-14} cy={-12} rx={26} ry={16} fill="#fbfbf5" />
                <ellipse cx={22} cy={-6} rx={16} ry={8} fill="#c0562f" />
                <circle cx={30} cy={-14} r={6} fill="#5f9e3a" />
                <Steam x={-14} y={-28} frame={frame} />
              </g>
            ) : (
              <g opacity={interpolate(frame, [0, 10], [0, 1], clamp)} transform={`translate(${m.x + 40}, ${bubbleY + Math.sin((frame + i * 10) / 9) * 8})`}>
                <circle r={36} fill="#fff" />
                <text y={21} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={56} fill={C.neon}>
                  ?
                </text>
              </g>
            )}
          </g>
        );
      })}
      {joy > 0
        ? [0, 1, 2, 3, 4].map((i) => {
            const t = ((frame - joyF + i * 9) % 50) / 50;
            return <Heart key={i} x={120 + i * 180 + Math.sin(t * 5 + i) * 16} y={560 - t * 300} s={2.2} o={joy * (1 - t)} />;
          })
        : null}
    </TallSvg>
  );
};

// ---------------- 3. dua pihak berjalan & bersalaman, tumpukan uang tumbuh ----------------
export const DealHandshake: React.FC<{ p: P }> = ({ p }) => {
  const { frame, fps, at, sp } = useT(p.start);
  const moneyF = at(p.beats?.[0], 20);
  const shakeF = at(p.beats?.[1], moneyF + 60);
  const arrive = Math.max(20, shakeF - 12);
  const k = interpolate(frame, [0, arrive], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const walkingNow = frame < arrive;
  const phase = (frame / fps) * 8;
  const lx = interpolate(k, [0, 1], [-140, 330]);
  const rx = interpolate(k, [0, 1], [1100, 630]);
  const shake = sp(shakeF - 6, 12);
  const pump = frame > shakeF ? Math.sin((frame - shakeF) / 3) * 10 * Math.max(0, 1 - (frame - shakeF) / 40) : 0;
  const stack = interpolate(frame, [moneyF, moneyF + 40], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const n = Math.round(stack * 10);
  const amt = sp(moneyF + 10, 11);
  const burst = interpolate(frame, [shakeF, shakeF + 18], [0, 1], clamp);
  const handY = G - 300;
  const amount = p.texts?.amount ?? "US$20,9 miliar";
  return (
    <TallSvg>
      <rect x={-40} y={G} width={W + 80} height={10} rx={5} fill="rgba(255,255,255,0.35)" />
      {Array.from({ length: n }).map((_, i) => (
        <g key={i}>
          <rect x={380} y={G - 34 - i * 34} width={200} height={32} rx={5} fill={i % 2 ? "#7fb77e" : "#93c98f"} stroke="#4f8a4e" strokeWidth={3} />
          <circle cx={480} cy={G - 18 - i * 34} r={9} fill="#4f8a4e" />
        </g>
      ))}
      <g opacity={amt} transform={`translate(480, 240) scale(${0.6 + 0.4 * amt})`}>
        <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={fitFs(amount, 860, 104)} fill="#fff">
          {amount}
        </text>
        <rect x={-130} y={30} width={260} height={10} rx={5} fill={C.neon} />
      </g>
      <Human x={lx} y={G} s={2} shirt="#2f4a6d" tie frame={frame} seed={3} walk={walkingNow ? phase : undefined} armR={interpolate(shake, [0, 1], [8, 78]) + pump} />
      <Human x={rx} y={G} s={2} shirt="#3a3f46" tie frame={frame} seed={4} walk={walkingNow ? phase + Math.PI : undefined} armL={interpolate(shake, [0, 1], [8, 78]) - pump} />
      <Label x={lx} y={500} text={p.texts?.left ?? "INPEX"} a={sp(6)} size={40} dark />
      <Label x={rx} y={500} text={p.texts?.right ?? "PERTAMINA"} a={sp(12)} size={40} dark />
      {burst > 0 && burst < 1
        ? Array.from({ length: 10 }).map((_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return <line key={i} x1={480 + Math.cos(a) * 30 * burst} y1={handY + Math.sin(a) * 30 * burst} x2={480 + Math.cos(a) * 110 * burst} y2={handY + Math.sin(a) * 110 * burst} stroke="#fff" strokeWidth={8} strokeLinecap="round" opacity={1 - burst} />;
          })
        : null}
    </TallSvg>
  );
};

// ---------------- 4. kilang LNG: tangki terisi, kapal LNG berlayar ke "dalam negeri" ----------------
export const LngPlant: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const prodF = at(p.beats?.[0], 15);
  const shipF = at(p.beats?.[1], prodF + 60);
  const arriveF = at(p.beats?.[2], shipF + 60);
  const land = 640;
  const sea = 720;
  const fill = interpolate(frame, [prodF, prodF + 50], [0.1, 0.85], { ...clamp, easing: ease });
  const prod = sp(prodF + 6, 12);
  const sk = interpolate(frame, [shipF, arriveF], [0, 1], { ...clamp, easing: ease });
  const sx = interpolate(sk, [0, 1], [260, 560]);
  const sy = interpolate(sk, [0, 1], [800, 900]);
  const share = sp(shipF, 12);
  const dest = sp(shipF + 10, 12);
  const bob = Math.sin(frame / 9) * 5;
  const flame = 1 + Math.sin(frame / 2.2) * 0.15;
  const tanks = [200, 470];
  return (
    <TallSvg>
      <defs>
        {tanks.map((cx, i) => (
          <clipPath key={i} id={`tank${i}`}>
            <circle cx={cx} cy={470} r={118} />
          </clipPath>
        ))}
      </defs>
      <path d={`M-40,${land} L700,${land} L760,${sea} L-40,${sea} Z`} fill="#7d6a55" />
      <rect x={700} y={250} width={20} height={390} fill="#9aa3ab" />
      <g transform={`translate(710, 252) scale(${1.5 * flame}, ${1.6 * flame})`}>
        <path d="M0,0 C-22,-16 -16,-44 0,-78 C14,-50 22,-24 0,0 Z" fill="#ff6a1f" />
        <path d="M0,0 C-10,-10 -8,-26 0,-44 C8,-28 10,-12 0,0 Z" fill="#ffd34d" />
      </g>
      <rect x={60} y={612} width={660} height={18} rx={9} fill="#b8c0c8" />
      {tanks.map((cx, i) => (
        <g key={cx}>
          <rect x={cx - 86} y={560} width={22} height={70} fill="#9aa3ab" />
          <rect x={cx + 64} y={560} width={22} height={70} fill="#9aa3ab" />
          <circle cx={cx} cy={470} r={120} fill="#f2f2f2" stroke="#c9d0d6" strokeWidth={7} />
          <rect clipPath={`url(#tank${i})`} x={cx - 120} y={470 + 120 - 240 * fill} width={240} height={240} fill={C.neon} opacity={0.88} />
          <ellipse cx={cx - 40} cy={420} rx={30} ry={16} fill="#fff" opacity={0.6} />
          <text x={cx} y={486} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={44} fill="#fff" opacity={fill > 0.3 ? 1 : 0}>
            LNG
          </text>
        </g>
      ))}
      {prod > 0 ? <Label x={360} y={240} text={p.texts?.prod ?? "9,5 juta ton/tahun"} a={prod} size={50} /> : null}
      <rect x={-40} y={sea} width={W + 80} height={TALL_H - sea + 60} fill="#1f4e6b" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${((i * 260 + frame * 3) % 1200) - 160},${sea + 50 + i * 70} q40,-16 80,0 t80,0`} stroke="rgba(255,255,255,0.35)" strokeWidth={6} fill="none" />
      ))}
      <g opacity={dest} transform={`translate(840, 950)`}>
        <ellipse cx={0} cy={10} rx={150} ry={40} fill="#c9a46a" />
        <path d="M-110,0 Q-50,-120 10,-40 Q60,-140 120,0 Z" fill="#5f9e3a" />
        <rect x={-6} y={-200} width={8} height={100} fill="#ddd" />
        <rect x={2} y={-200} width={66} height={22} fill="#e53935" />
        <rect x={2} y={-178} width={66} height={22} fill="#fff" />
      </g>
      {dest > 0 ? <Label x={770} y={700} text={p.texts?.dest ?? "DALAM NEGERI"} a={dest} size={36} dark /> : null}
      <g transform={`translate(${sx}, ${sy + bob}) scale(1.35)`}>
        <path d="M-130,0 L130,0 L100,52 L-104,52 Z" fill="#b5332a" />
        <rect x={-130} y={-8} width={260} height={12} fill="#f2f2f2" />
        {[-70, 0, 70].map((dx) => (
          <path key={dx} d={`M${dx - 30},-8 A30,28 0 0 1 ${dx + 30},-8 Z`} fill="#f2f2f2" stroke="#c9d0d6" strokeWidth={3} />
        ))}
        <rect x={96} y={-44} width={30} height={38} rx={4} fill="#f2f2f2" />
      </g>
      {share > 0 ? <Label x={sx} y={sy - 90 + bob} text={p.texts?.share ?? "5 juta ton"} a={share} size={44} /> : null}
    </TallSvg>
  );
};

// ---------------- 5. pekerja proyek berdatangan + hitungan ----------------
export const WorkerCrowd: React.FC<{ p: P }> = ({ p }) => {
  const { frame, fps, at, sp } = useT(p.start);
  const f0 = at(p.beats?.[0], 0);
  const total = parseInt((p.texts?.count ?? "12000").replace(/\D/g, ""), 10) || 12000;
  const cnt = Math.round(interpolate(frame, [f0, f0 + fps * 2], [0, total], { ...clamp, easing: Easing.out(Easing.cubic) }));
  const lab = sp(f0, 12);
  const rows = [
    { y: 470, s: 1.0, speed: 3.4, gap: 180, off: 60 },
    { y: 625, s: 1.3, speed: 4.4, gap: 240, off: 0 },
  ];
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
      {/* derek konstruksi di belakang */}
      <g opacity={0.5}>
        <rect x={760} y={60} width={16} height={340} fill="#e0a800" />
        <rect x={560} y={60} width={300} height={14} fill="#e0a800" />
        <line x1={600} y1={74} x2={600} y2={180} stroke="#ccc" strokeWidth={3} />
        <rect x={585} y={180} width={30} height={20} fill="#9aa3ab" />
      </g>
      <defs>
        <clipPath id="crowdClip">
          <rect x={0} y={-200} width={W} height={H + 200} />
        </clipPath>
      </defs>
      <g clipPath="url(#crowdClip)">
      {rows.map((r, ri) =>
        Array.from({ length: Math.ceil(1200 / r.gap) }).map((_, i, arr) => {
          const x = ((frame * r.speed + i * r.gap + r.off) % (r.gap * arr.length)) - 120;
          return (
            <Human
              key={`${ri}-${i}`}
              x={x}
              y={r.y}
              s={r.s}
              shirt={["#2f4a6d", "#3a3f46", "#5b6b7a"][i % 3]}
              hat="helmet"
              vest
              frame={frame}
              seed={ri * 9 + i}
              walk={(frame / fps) * 9 + i * 1.3}
            />
          );
        }),
      )}
      </g>
      <g opacity={lab} transform={`translate(480, 130) scale(${0.7 + 0.3 * lab})`}>
        <text x={0} y={0} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={120} fill="#fff" style={{ filter: "drop-shadow(0 6px 12px rgba(0,0,0,0.6))" }}>
          {cnt.toLocaleString("id-ID")}
        </text>
      </g>
      {lab > 0 ? <Label x={480} y={205} text={p.texts?.unit ?? "tenaga kerja"} a={lab} size={40} /> : null}
    </svg>
  );
};

// ---------------- 6. jalan panjang tahapan proyek: baru sampai tahap awal ----------------
export const LongRoad: React.FC<{ p: P }> = ({ p }) => {
  const { frame, fps, at, sp } = useT(p.start);
  const stages = (p.texts?.stages ?? "Peresmian,Desain FEED,Dana cair,Konstruksi").split(",").map((s) => s.trim());
  const reach = Math.max(0, Math.min(stages.length - 1, parseInt(p.texts?.reach ?? "1", 10)));
  const b0 = at(p.beats?.[0], 30);
  const posts = stages.map((_, i) => 120 + (i * 720) / Math.max(1, stages.length - 1));
  const len = Math.round((p.end - p.start) * fps);
  const x =
    frame < b0
      ? interpolate(frame, [0, b0], [-60, posts[reach]], { ...clamp, easing: Easing.out(Easing.quad) })
      : interpolate(frame, [b0, len], [posts[reach], posts[reach] + 80], clamp);
  const phase = (frame / fps) * (frame < b0 ? 8 : 4.5);
  const roadY = 860;
  return (
    <TallSvg>
      <rect x={-40} y={roadY} width={W + 80} height={150} fill="#3a3a3a" />
      {Array.from({ length: 12 }).map((_, i) => (
        <rect key={i} x={((i * 110 - frame * 0.6) % 1320) - 40} y={roadY + 66} width={60} height={12} rx={6} fill="rgba(255,255,255,0.6)" />
      ))}
      {posts.map((px, i) => {
        const passed = i < reach || (i === reach && frame >= b0);
        const a = sp(i * 5, 13);
        const dim = i > reach;
        const later = p.beats?.[1 + (i - reach - 1)];
        const pulse = dim && later !== undefined ? sp(at(later, 0), 10) : 0;
        const fs = Math.min(34, 190 / (stages[i].length * 0.6));
        return (
          <g key={i} opacity={a * (dim ? 0.5 + 0.5 * pulse : 1)}>
            <rect x={px - 7} y={420} width={14} height={440} fill="#c9c2b4" />
            <rect x={px - 104} y={350} width={208} height={84} rx={14} fill={passed ? C.neon : "#f2ede4"} />
            <text x={px} y={404} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={fs} fill={passed ? "#fff" : "#141414"}>
              {stages[i]}
            </text>
            {passed ? (
              <g transform={`translate(${px + 90}, 346)`}>
                <circle r={26} fill="#fff" />
                <path d="M-11,0 L-3,9 L12,-9" stroke={C.neon} strokeWidth={7} fill="none" strokeLinecap="round" />
              </g>
            ) : null}
          </g>
        );
      })}
      <Human x={x} y={roadY + 70} s={1.75} shirt="#2f4a6d" hat="helmetWhite" holding="plan" frame={frame} seed={5} walk={phase} armL={30} />
    </TallSvg>
  );
};

// ---------------- 7. tenaga lokal dapat helm proyek, warung tumbuh ----------------
export const LocalEconomy: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const hireF = at(p.beats?.[0], 20);
  const shopF = at(p.beats?.[1], hireF + 50);
  const shop = sp(shopF, 12);
  const coin = interpolate(frame, [shopF + 12, shopF + 60], [0, 1], clamp);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
      <Ground y={570} />
      {[110, 270, 430].map((x, i) => {
        const drop = interpolate(frame, [hireF + i * 6, hireF + i * 6 + 12], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
        const hired = drop >= 1;
        return (
          <g key={x}>
            <Human x={x} y={570} s={1.3} shirt={["#e9c46a", "#7fb77e", "#5aa0e0"][i]} hat={frame >= hireF + i * 6 ? "helmet" : "none"} hatDrop={drop} vest={hired} frame={frame} seed={10 + i} armR={hired ? 150 + Math.sin(frame / 4 + i) * 10 : 10} />
            {hired ? <Heart x={x} y={260 - ((frame - hireF) % 40)} s={1.8} o={1 - ((frame - hireF) % 40) / 40} /> : null}
          </g>
        );
      })}
      {(p.texts?.left ?? "Tenaga lokal") ? <Label x={270} y={120} text={p.texts?.left ?? "Tenaga lokal"} a={sp(hireF, 12)} size={42} /> : null}
      {/* warung */}
      <g opacity={0.35 + 0.65 * shop} transform={`translate(740, 570) scale(1.1)`}>
        <rect x={-150} y={-190} width={300} height={190} fill="#e9e2d4" />
        <rect x={-150} y={-90} width={300} height={16} fill="#a8703f" />
        <g transform={`scale(1, ${0.2 + 0.8 * shop})`} style={{ transformOrigin: "0px -190px" }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <path key={i} d={`M${-170 + i * 57},-190 l57,0 l0,40 a28.5,16 0 0 1 -57,0 Z`} fill={i % 2 ? "#fff" : C.neon} />
          ))}
        </g>
        {shop > 0.5
          ? [-110, -60, -10, 40, 90].map((gx, i) => <rect key={i} x={gx} y={-122} width={34} height={32} rx={6} fill={["#e0a800", "#5f9e3a", "#c0562f", "#5aa0e0", "#e0a800"][i]} />)
          : null}
        <rect x={-150} y={-74} width={300} height={74} fill="#c9b796" />
      </g>
      <Human x={interpolate(shop, [0, 1], [1040, 900])} y={570} s={1.15} shirt="#3a3f46" hat="hijab" hair="#8a3b3b" frame={frame} seed={20} walk={shop < 0.95 ? frame / 3 : undefined} />
      {coin > 0
        ? [0, 1, 2].map((i) => {
            const t = Math.max(0, Math.min(1, coin * 1.6 - i * 0.3));
            return t > 0 && t < 1 ? <circle key={i} cx={740 + (i - 1) * 60} cy={300 - t * 140} r={18} fill="#ffc928" stroke="#e0a800" strokeWidth={4} opacity={1 - t * 0.6} /> : null;
          })
        : null}
      <Label x={740} y={250} text={p.texts?.right ?? "Usaha daerah"} a={shop} size={42} />
    </svg>
  );
};

// ---------------- 8. barisan pekerja & warga melambai (apresiasi) ----------------
export const ThanksWorkers: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const labels = (p.texts?.labels ?? "Insinyur,Teknisi,Pekerja,Warga pesisir").split(",").map((s) => s.trim());
  const kinds: Array<Partial<HumanProps>> = [
    { hat: "helmetWhite", shirt: "#f2f2f2", holding: "plan" },
    { hat: "cap", shirt: "#2f4a6d", holding: "wrench" },
    { hat: "helmet", shirt: "#3a3f46", vest: true },
    { hat: "fisher", shirt: "#7fb77e", skin: "#c98f65" },
  ];
  if (p.texts?.kind === "masjid") {
    kinds.splice(0, kinds.length,
      { hat: "peci", shirt: "#f2f2f2" },
      { hat: "peci", shirt: "#2f6d5a" },
      { hat: "hijab", hair: "#b41e27", shirt: "#e8d9c4" },
      { hat: "cap", shirt: "#3a5a8a" });
  }
  const n = labels.length;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
      <Ground y={580} />
      {labels.map((l, i) => {
        const f0 = at(p.beats?.[i], 6 + i * 12);
        const a = sp(f0, 11);
        const x = 130 + (i * 700) / Math.max(1, n - 1);
        const wave = a > 0.5 ? 150 + Math.sin((frame - f0) / 3.5) * 22 : 10;
        return (
          <g key={i} opacity={Math.min(1, a * 1.3)}>
            <g transform={`translate(0, ${(1 - a) * 80})`}>
              <Human x={x} y={580} s={1.4} frame={frame} seed={30 + i} armR={wave} {...kinds[i % kinds.length]} />
            </g>
            <Label x={x} y={628} text={l} a={a} size={30} dark />
            {a > 0.8 ? <Heart x={x + 50} y={240 - ((frame - f0) % 45) * 2} s={1.8} o={1 - ((frame - f0) % 45) / 45} /> : null}
          </g>
        );
      })}
    </svg>
  );
};

export const SCENES2 = {
  "tv-news": TvNews,
  "family-table": FamilyTable,
  "deal-handshake": DealHandshake,
  "lng-plant": LngPlant,
  "worker-crowd": WorkerCrowd,
  "long-road": LongRoad,
  "local-economy": LocalEconomy,
  "thanks-workers": ThanksWorkers,
} as const;
export type Scene2 = keyof typeof SCENES2;
export const TALL_SCENES = new Set<string>(["tv-news", "family-table", "deal-handshake", "lng-plant", "long-road"]);
