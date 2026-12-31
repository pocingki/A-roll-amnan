import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT } from "../theme";
import { Heart, Human, Label, TALL_H } from "./anim2";

// Adegan berkarakter (kanvas tinggi 960 x 1100) — politik/lembaga: daftar bocor, rapat tengah malam,
// data diubah, perintah staf, pintu yang tak dibuka.
const W = 960;
const G = 1010;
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

const Tall: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={W} height={TALL_H} viewBox={`0 0 ${W} ${TALL_H}`} style={{ overflow: "visible" }}>
    {children}
  </svg>
);
const Floor = () => <rect x={-40} y={G} width={W + 80} height={10} rx={5} fill="rgba(255,255,255,0.35)" />;
const Txt: React.FC<{ x: number; y: number; size: number; fill?: string; children: React.ReactNode; anchor?: "start" | "middle" | "end"; o?: number }> = ({ x, y, size, fill = "#141414", children, anchor = "middle", o = 1 }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={FONT} fontWeight={800} fontSize={size} fill={fill} opacity={o}>
    {children}
  </text>
);
const Check: React.FC<{ x: number; y: number; s?: number; ok?: boolean; a?: number }> = ({ x, y, s = 1, ok = true, a = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s * a})`} opacity={a}>
    <circle r={20} fill={ok ? "#2e9e5b" : C.neon} />
    {ok ? (
      <path d="M-9,0 L-3,7 L10,-8" stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M-8,-8 L8,8 M8,-8 L-8,8" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
    )}
  </g>
);
const Bubble: React.FC<{ x: number; y: number; text: string; a: number; dark?: boolean; tailX?: number }> = ({ x, y, text, a, dark, tailX = 0 }) => {
  const w = Math.max(140, text.length * 21 + 50);
  return (
    <g opacity={a} transform={`translate(${x},${y}) scale(${0.6 + 0.4 * a})`}>
      <rect x={-w / 2} y={-44} width={w} height={74} rx={22} fill={dark ? "#141414" : "#fff"} />
      <path d={`M${tailX - 14},28 L${tailX + 14},28 L${tailX},56 Z`} fill={dark ? "#141414" : "#fff"} />
      <Txt x={0} y={4} size={34} fill={dark ? "#fff" : "#141414"}>
        {text}
      </Txt>
    </g>
  );
};

// ---------- 1. daftar 7 nama beredar → hasil akhir sama persis ----------
export const LeakedList: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const n = Math.max(3, Math.min(9, p.count ?? 7));
  const f0 = at(p.beats?.[0], 0);
  const f1 = at(p.beats?.[1], f0 + 30);
  const f2 = at(p.beats?.[2], f1 + 90);
  // baris kartu A muncul satu per satu, merata dari f1 sampai sebelum f2
  const step = Math.max(8, (f2 - 10 - f1) / n);
  const rowF = (i: number) => f1 + i * step;
  const cardA = sp(f0, 14);
  const cardB = sp(f2 - 4, 14);
  const widths = Array.from({ length: n }).map((_, i) => 150 + ((i * 53) % 110));
  const rowH = 62;
  const filled = Array.from({ length: n }).filter((_, i) => frame >= rowF(i)).length;
  const card = (x: number, title: string, a: number, isB: boolean) => (
    <g opacity={a} transform={`translate(${x + (isB ? (1 - a) * 300 : 0)}, ${80 + (isB ? 0 : (1 - a) * 60)})`}>
      <rect x={0} y={0} width={400} height={110 + n * rowH} rx={18} fill="#f4f1ea" />
      <rect x={0} y={0} width={400} height={78} rx={18} fill={isB ? C.neon : "#141414"} />
      <rect x={0} y={50} width={400} height={28} fill={isB ? C.neon : "#141414"} />
      <Txt x={200} y={52} size={34} fill="#fff">
        {title}
      </Txt>
      {widths.map((w, i) => {
        const r = isB ? sp(f2 + i * 4, 14) : sp(rowF(i), 14);
        const grow = isB ? 1 : interpolate(frame, [rowF(i), rowF(i) + step * 0.8], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
        return (
          <g key={i} opacity={Math.min(1, r * 1.4)}>
            <circle cx={44} cy={112 + i * rowH} r={21 * (0.6 + 0.4 * r)} fill={isB ? C.neon : "#141414"} />
            <Txt x={44} y={122 + i * rowH} size={26} fill="#fff">
              {i + 1}
            </Txt>
            <rect x={80} y={99 + i * rowH} width={w * grow} height={26} rx={8} fill="#2b2b2b" />
            {isB ? <Check x={360} y={112 + i * rowH} s={0.8} a={sp(f2 + 8 + i * 4, 12)} /> : null}
          </g>
        );
      })}
    </g>
  );
  // kaca pembesar menyisir baris yang sedang ditulis
  const lensRow = Math.min(n - 1, Math.max(0, (frame - f1) / step));
  const lensA = frame >= f1 && frame < f2 ? 1 : 0;
  const lensX = 40 + 80 + 120 + Math.sin(frame / 7) * 60;
  const lensY = 80 + 112 + lensRow * rowH;
  const eq = sp(f2 + 8, 10);
  const surprise = sp(f2 + 10, 10);
  const whisper = sp(f0 + 6, 11) * (frame < f1 + step * 2 ? 1 : interpolate(frame, [f1 + step * 2, f1 + step * 2 + 8], [1, 0], clamp));
  const talk = Math.sin(frame / 5);
  return (
    <Tall>
      <Floor />
      {card(40, p.texts?.left ?? "BEREDAR 2021", cardA, false)}
      {card(520, p.texts?.right ?? "HASIL AKHIR", cardB, true)}
      {lensA ? (
        <g transform={`translate(${lensX}, ${lensY})`}>
          <circle r={46} fill="rgba(255,255,255,0.18)" stroke="#e0b040" strokeWidth={10} />
          <rect x={30} y={30} width={18} height={70} rx={8} fill="#5a3a24" transform="rotate(-45 30 30)" />
        </g>
      ) : null}
      {frame >= f1 && frame < f2 ? (
        <g transform={`translate(660, 300)`}>
          <circle r={86} fill="#141414" />
          <Txt x={0} y={30} size={88} fill="#fff">
            {`${filled}`}
          </Txt>
          <Txt x={0} y={66} size={22} fill="#fff" o={0.8}>
            nama
          </Txt>
        </g>
      ) : null}
      {eq > 0 ? (
        <g opacity={eq} transform={`translate(480, ${110 + (n * rowH) / 2 + 60}) scale(${eq})`}>
          <circle r={44} fill="#fff" />
          <Txt x={0} y={22} size={64} fill={C.neon}>
            =
          </Txt>
        </g>
      ) : null}
      {surprise > 0 ? <Label x={480} y={190 + n * rowH + 70} text={p.texts?.match ?? "SAMA PERSIS"} a={surprise} size={52} /> : null}
      {whisper > 0.02 ? <Bubble x={470} y={700} text={p.texts?.whisper ?? "psst... bocoran"} a={whisper} dark tailX={-120} /> : null}
      <Human x={250 + interpolate(whisper, [0, 1], [0, 30])} y={G} s={1.45} shirt="#3a3f46" tie frame={frame} seed={3}
        armR={frame < f2 ? 95 + talk * 14 : interpolate(surprise, [0, 1], [95, 160])} armL={interpolate(surprise, [0, 1], [8, 160])} />
      <Human x={720} y={G} s={1.45} shirt="#2f4a6d" hat="peci" frame={frame} seed={6}
        armL={frame < f2 ? 40 + Math.max(0, Math.sin(frame / 9)) * 30 : interpolate(surprise, [0, 1], [40, 165])}
        armR={interpolate(surprise, [0, 1], [8, 165]) + (surprise > 0.9 ? Math.sin(frame / 3) * 10 : 0)} />
    </Tall>
  );
};

// ---------- 2. rapat tengah malam: diskors → hasil dari hitungan kursi → bukan voting ----------
export const MidnightMeeting: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const f0 = at(p.beats?.[0], 8);
  const f1 = at(p.beats?.[1], f0 + 60);
  const f2 = at(p.beats?.[2], f1 + 60);
  const night = interpolate(frame, [f0, f0 + 20], [0, 1], { ...clamp, easing: ease });
  const skors = sp(f0, 11);
  const board = sp(f1, 13);
  const vote = sp(f2, 10);
  const cross = interpolate(frame, [f2 + 8, f2 + 18], [0, 1], clamp);
  const minute = interpolate(frame, [0, f0 + 20], [300, 360], { ...clamp, easing: ease });
  const seatY = 965;
  const tableY = 830;
  const ppl = [140, 370, 590, 820];
  const bars = [0.95, 0.75, 0.6, 0.45, 0.3];
  return (
    <Tall>
      {/* jendela + bulan */}
      <rect x={60} y={60} width={300} height={260} rx={12} fill={`rgb(${40 - 25 * night},${70 - 45 * night},${110 - 60 * night})`} stroke="#d9d0c0" strokeWidth={10} />
      <line x1={210} y1={60} x2={210} y2={320} stroke="#d9d0c0" strokeWidth={8} />
      <circle cx={140} cy={150} r={44} fill="#f6e7a1" opacity={night} />
      <circle cx={162} cy={136} r={40} fill={`rgb(${15},${25},${50})`} opacity={night} />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={250 + i * 28} cy={110 + (i % 2) * 70} r={4} fill="#fff" opacity={night * (0.5 + 0.5 * Math.sin(frame / 6 + i))} />
      ))}
      {/* jam */}
      <g transform="translate(480, 190)">
        <circle r={100} fill="#f4f1ea" stroke="#141414" strokeWidth={10} />
        {Array.from({ length: 12 }).map((_, i) => (
          <rect key={i} x={-3} y={-88} width={6} height={14} fill="#141414" transform={`rotate(${i * 30})`} />
        ))}
        <rect x={-5} y={-55} width={10} height={60} rx={5} fill="#141414" transform={`rotate(${(minute / 60) * 30 + 330 - 330})`} />
        <rect x={-3.5} y={-82} width={7} height={86} rx={4} fill={C.neon} transform={`rotate(${(minute % 60) * 6})`} />
        <circle r={9} fill="#141414" />
      </g>
      <g opacity={night}>
        <Label x={480} y={350} text={p.texts?.clock ?? "TENGAH MALAM"} a={night} size={34} dark />
      </g>
      {/* papan kursi fraksi */}
      <g opacity={board} transform={`translate(640, ${80 + (1 - board) * 40})`}>
        <rect x={0} y={0} width={280} height={300} rx={14} fill="#f4f1ea" />
        <Txt x={140} y={46} size={28}>
          {p.texts?.board ?? "KURSI FRAKSI"}
        </Txt>
        {bars.map((b, i) => {
          const g = interpolate(frame, [f1 + 6 + i * 4, f1 + 22 + i * 4], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
          return <rect key={i} x={30 + i * 46} y={270 - 190 * b * g} width={34} height={190 * b * g} rx={6} fill={i === 0 ? C.neon : ["#141414", "#5b6b7a", "#e0a800", "#2f4a6d"][i - 1]} />;
        })}
      </g>
      {/* orang duduk */}
      {ppl.map((x, i) => (
        <Human key={i} x={x} y={seatY} s={1.3} seated shirt={["#2f4a6d", "#3a3f46", "#141414", "#5b6b7a"][i]} hat={i % 2 ? "none" : "peci"} tie frame={frame} seed={i + 2}
          armL={i === 1 ? interpolate(board, [0, 1], [20, 120]) : 22} armR={22} />
      ))}
      <rect x={20} y={tableY + 12} width={920} height={40} rx={10} fill="#5a3a24" />
      <rect x={10} y={tableY} width={940} height={24} rx={10} fill="#8a5a3a" />
      {ppl.map((x, i) => (
        <rect key={i} x={x - 6} y={tableY - 60} width={12} height={60} fill="#222" />
      ))}
      {ppl.map((x, i) => (
        <circle key={`m${i}`} cx={x} cy={tableY - 64} r={12} fill="#444" />
      ))}
      {/* skors */}
      {skors > 0 && frame < f1 ? <Label x={480} y={640} text={p.texts?.skors ?? "RAPAT DISKORS"} a={skors} size={50} /> : null}
      {/* malam: gelapkan ruangan */}
      <rect x={-40} y={-40} width={W + 80} height={TALL_H + 80} fill="#000" opacity={0.25 * night * (1 - board * 0.6)} />
      {/* bukan voting */}
      {vote > 0 ? (
        <g opacity={vote} transform={`translate(480, 600) scale(${vote})`}>
          <rect x={-120} y={-80} width={240} height={170} rx={12} fill="#f4f1ea" stroke="#141414" strokeWidth={6} />
          <rect x={-60} y={-86} width={120} height={14} rx={6} fill="#141414" />
          <rect x={-30} y={-150 + (1 - vote) * 40} width={60} height={80} rx={6} fill="#fff" stroke="#999" strokeWidth={3} />
          <Txt x={0} y={30} size={40}>
            {p.texts?.vote ?? "VOTING"}
          </Txt>
          <path d={`M-150,-110 L${-150 + 300 * cross},${-110 + 230 * cross}`} stroke={C.neon} strokeWidth={22} strokeLinecap="round" />
          <path d={`M150,-110 L${150 - 300 * cross},${-110 + 230 * cross}`} stroke={C.neon} strokeWidth={22} strokeLinecap="round" />
        </g>
      ) : null}
    </Tall>
  );
};

// ---------- 3. KPU pusat memerintah → data diubah TMS → MS → lolos ----------
export const DataEdit: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const f0 = at(p.beats?.[0], 10);
  const f1 = at(p.beats?.[1], f0 + 40);
  const f2 = at(p.beats?.[2], f1 + 50);
  const mon = sp(0, 14);
  const order = sp(f0, 10);
  const form = sp(6, 14);
  const flip = (i: number) => frame >= f1 + i * 6;
  const lolos = sp(f2, 10);
  const items = (p.texts?.items ?? "Anggota,Kantor,Pengurus").split(",").map((x) => x.trim());
  const typing = frame > f0 && frame < f2 + 10;
  return (
    <Tall>
      <Floor />
      {/* monitor KPU pusat */}
      <g opacity={mon} transform={`translate(40, ${80 + (1 - mon) * 40})`}>
        <rect x={0} y={0} width={400} height={320} rx={18} fill="#1b1b1b" />
        <svg x={16} y={16} width={368} height={250}>
          <rect width={368} height={250} fill="#24364a" />
          <Human x={184} y={420} s={1.4} shirt="#141414" tie frame={frame} seed={8} armR={interpolate(order, [0, 1], [8, 120]) + Math.sin(frame / 4) * 8 * order} />
        </svg>
        <rect x={0} y={266} width={400} height={54} fill="#1b1b1b" />
        <Txt x={200} y={304} size={30} fill="#fff">
          {p.texts?.boss ?? "KPU PUSAT"}
        </Txt>
      </g>
      {order > 0 ? <Bubble x={240} y={470} text={p.texts?.order ?? "Ubah datanya!"} a={order} dark tailX={-40} /> : null}
      {/* formulir */}
      <g opacity={form} transform={`translate(480, ${80 + (1 - form) * 50})`}>
        <rect x={0} y={0} width={440} height={130 + items.length * 80} rx={18} fill="#f4f1ea" />
        <Txt x={220} y={52} size={30}>
          {p.texts?.form ?? "DATA PARTAI"}
        </Txt>
        {items.map((it, i) => (
          <g key={i}>
            <Txt x={40} y={130 + i * 80} size={32} anchor="start">
              {it}
            </Txt>
            <Check x={385} y={120 + i * 80} s={1.1} ok={flip(i)} a={1} />
          </g>
        ))}
        {(() => {
          const ok = frame >= f1 + items.length * 6;
          const pop = ok ? sp(f1 + items.length * 6, 10) : 1;
          return (
            <g transform={`translate(220, ${110 + items.length * 80}) scale(${0.85 + 0.15 * pop})`}>
              <rect x={-200} y={-34} width={400} height={56} rx={10} fill="none" stroke={ok ? "#2e9e5b" : C.neon} strokeWidth={6} />
              <Txt x={0} y={6} size={28} fill={ok ? "#2e9e5b" : C.neon}>
                {ok ? p.texts?.ms ?? "MEMENUHI SYARAT" : p.texts?.tms ?? "TIDAK MEMENUHI SYARAT"}
              </Txt>
            </g>
          );
        })()}
      </g>
      {/* meja KPU daerah */}
      <Human x={700} y={985} s={1.5} seated shirt="#5b6b7a" frame={frame} seed={9}
        armL={typing ? 60 + Math.sin(frame / 1.6) * 10 : 25} armR={typing ? 60 + Math.cos(frame / 1.6) * 10 : 25} />
      <rect x={460} y={830} width={480} height={26} rx={8} fill="#8a5a3a" />
      <rect x={480} y={856} width={24} height={154} fill="#5a3a24" />
      <rect x={896} y={856} width={24} height={154} fill="#5a3a24" />
      <path d="M560,830 L600,740 L760,740 L740,830 Z" fill="#9aa3ab" />
      <rect x={560} y={822} width={200} height={10} rx={4} fill="#c9d0d6" />
      <Label x={700} y={620} text={p.texts?.worker ?? "KPU DAERAH"} a={form} size={34} dark />
      {lolos > 0 ? (
        <g>
          <Label x={260} y={720} text={p.texts?.lolos ?? "LOLOS"} a={lolos} size={64} />
          {Array.from({ length: 12 }).map((_, i) => {
            const t = interpolate(frame, [f2, f2 + 30], [0, 1], clamp);
            const a = (i / 12) * Math.PI * 2;
            return <rect key={i} x={260 + Math.cos(a) * 160 * t} y={700 + Math.sin(a) * 110 * t} width={14} height={8} fill={i % 2 ? C.neon : "#ffd34d"} opacity={1 - t} transform={`rotate(${i * 30} ${260 + Math.cos(a) * 160 * t} ${700 + Math.sin(a) * 110 * t})`} />;
          })}
        </g>
      ) : null}
    </Tall>
  );
};

// ---------- 4. atasan membisiki staf → pasal diselipkan ke dokumen ----------
export const StaffOrder: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const f0 = at(p.beats?.[0], 8);
  const f1 = at(p.beats?.[1], f0 + 36);
  const doc = sp(0, 14);
  const whisper = sp(f0, 11);
  const slip = interpolate(frame, [f1, f1 + 16], [0, 1], { ...clamp, easing: ease });
  const glow = slip >= 1 ? 0.5 + 0.5 * Math.sin((frame - f1) / 4) : 0;
  const lean = interpolate(whisper, [0, 1], [0, 40]);
  return (
    <Tall>
      <Floor />
      <g opacity={doc} transform={`translate(270, ${70 + (1 - doc) * 40})`}>
        <rect x={0} y={0} width={420} height={500} rx={16} fill="#f4f1ea" />
        <rect x={0} y={0} width={420} height={80} rx={16} fill="#141414" />
        <rect x={0} y={50} width={420} height={30} fill="#141414" />
        <Txt x={210} y={54} size={30} fill="#fff">
          {p.texts?.doc ?? "PERATURAN KPU"}
        </Txt>
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={40} y={120 + i * 46} width={[320, 280, 340, 300, 260][i]} height={18} rx={8} fill="#c9c2b4" />
        ))}
        {/* celah tempat pasal diselipkan */}
        <rect x={30} y={350} width={360} height={110} rx={12} fill="none" stroke={C.neon} strokeWidth={5} strokeDasharray="14 10" opacity={1 - slip} />
      </g>
      {/* kertas pasal masuk */}
      <g transform={`translate(${interpolate(slip, [0, 1], [820, 300])}, ${interpolate(slip, [0, 1], [640, 420])})`} opacity={whisper}>
        <rect x={0} y={0} width={360} height={110} rx={12} fill={C.neon} style={{ filter: glow ? `drop-shadow(0 0 ${18 * glow}px rgba(255,80,80,0.9))` : undefined }} />
        <Txt x={180} y={48} size={30} fill="#fff">
          {p.texts?.pasal ?? "PASAL IJAZAH"}
        </Txt>
        <Txt x={180} y={86} size={24} fill="#fff">
          {p.texts?.pasalSub ?? "pengecualian"}
        </Txt>
      </g>
      <Human x={300 + lean} y={G} s={1.75} shirt="#141414" tie frame={frame} seed={11} armR={interpolate(whisper, [0, 1], [8, 70])} />
      <Human x={680} y={G} s={1.6} shirt="#5b6b7a" frame={frame} seed={12} armR={interpolate(slip, [0, 1], [8, 120])} />
      <Label x={300 + lean} y={590} text={p.texts?.boss ?? "ATASAN"} a={doc} size={34} dark />
      <Label x={680} y={590} text={p.texts?.staff ?? "STAF KPU"} a={doc} size={34} dark />
      {whisper > 0 && slip < 1 ? <Bubble x={500} y={540} text={p.texts?.whisper ?? "sst... masukkan"} a={whisper} tailX={-60} /> : null}
    </Tall>
  );
};

// ---------- 5. mengetuk pintu berkali-kali → tidak dibuka ----------
export const KnockIgnored: React.FC<{ p: P }> = ({ p }) => {
  const { frame, fps, at, sp } = useT(p.start);
  const knocks = (p.beats ?? []).slice(0, -1).map((b) => at(b, 0));
  const kn = knocks.length ? knocks : [20, 50, 80];
  const ignoreF = at(p.beats?.[p.beats.length - 1], kn[kn.length - 1] + 40);
  const arriveF = Math.max(10, kn[0] - 8);
  const walkK = interpolate(frame, [0, arriveF], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const x = interpolate(walkK, [0, 1], [-120, 400]);
  const done = kn.filter((f) => frame >= f).length;
  const lastK = kn[Math.max(0, done - 1)];
  const since = frame - lastK;
  const knocking = done > 0 && since < 14 && frame < ignoreF;
  const armR = frame < arriveF ? 10 : frame >= ignoreF ? 0 : 92 + (knocking ? Math.sin(since * 1.4) * 12 : 0);
  const shrug = sp(ignoreF, 11);
  const ring = done > 0 ? interpolate(since, [0, 14], [0, 1], clamp) : 1;
  return (
    <Tall>
      <Floor />
      {/* dinding + pintu */}
      <rect x={560} y={130} width={420} height={880} fill="#3a2f2a" />
      <rect x={600} y={290} width={320} height={720} rx={10} fill="#8a5a3a" stroke="#5a3a24" strokeWidth={12} />
      <rect x={640} y={330} width={240} height={280} rx={8} fill="none" stroke="#5a3a24" strokeWidth={8} />
      <rect x={640} y={650} width={240} height={300} rx={8} fill="none" stroke="#5a3a24" strokeWidth={8} />
      <circle cx={650} cy={660} r={14} fill="#e0b040" />
      <rect x={630} y={180} width={260} height={74} rx={10} fill="#e0b040" />
      <Txt x={760} y={230} size={fitSize(p.texts?.door ?? "MENSESNEG", 220, 40)} fill="#141414">
        {p.texts?.door ?? "MENSESNEG"}
      </Txt>
      {/* gelombang ketukan */}
      {done > 0 && ring < 1 && frame < ignoreF ? (
        <g opacity={1 - ring}>
          <circle cx={600} cy={560} r={20 + ring * 70} fill="none" stroke="#fff" strokeWidth={6} />
          <Txt x={520} y={470 - ring * 30} size={46} fill="#fff">
            TOK!
          </Txt>
        </g>
      ) : null}
      <Human x={x} y={G} s={1.8} shirt="#6d2b2b" hair="#a8a8a8" glasses frame={frame} seed={14} walk={frame < arriveF ? (frame / fps) * 8 : undefined}
        armR={armR + shrug * 60} armL={8 + shrug * 70} />
      <Label x={x} y={560} text={p.texts?.who ?? "HADAR"} a={sp(4)} size={36} dark />
      {/* hitungan */}
      {done > 0 ? (
        <g transform={`translate(230, 180) scale(${0.8 + 0.2 * sp(lastK, 9)})`}>
          <circle r={92} fill={C.neon} />
          <Txt x={0} y={26} size={78} fill="#fff">
            {`${done}x`}
          </Txt>
        </g>
      ) : null}
      {p.texts?.year ? <Label x={230} y={330} text={p.texts.year} a={done > 0 ? 1 : 0} size={34} dark /> : null}
      {shrug > 0 ? (
        <g>
          <Label x={480} y={420} text={p.texts?.ignored ?? "NGGAK DIGUBRIS"} a={shrug} size={54} />
          <path d={`M${x + 40},${G - 360} q12,22 0,34 q-12,-12 0,-34 Z`} fill="#8fd3ff" opacity={shrug} transform={`translate(0, ${((frame - ignoreF) % 30) * 1.2})`} />
        </g>
      ) : null}
    </Tall>
  );
};
const fitSize = (t: string, maxW: number, max: number) => Math.min(max, maxW / (Math.max(1, t.length) * 0.64));

// ---------- bendera sederhana (SVG) ----------
type FlagCode = "ru" | "cn" | "my" | "id" | "us" | "cu" | "un";
const Flag: React.FC<{ code: FlagCode; w: number; h: number }> = ({ code, w, h }) => {
  const s = (y: number, hh: number, fill: string, k: string) => <rect key={k} x={0} y={y} width={w} height={hh} fill={fill} />;
  const star = (cx: number, cy: number, r: number, fill: string, k?: string) => {
    const pts = Array.from({ length: 10 })
      .map((_, i) => {
        const rr = i % 2 ? r * 0.42 : r;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        return `${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`;
      })
      .join(" ");
    return <polygon key={k} points={pts} fill={fill} />;
  };
  let body: React.ReactNode = null;
  if (code === "ru") body = [s(0, h / 3, "#fff", "a"), s(h / 3, h / 3, "#1c3f94", "b"), s((2 * h) / 3, h / 3, "#d52b1e", "c")];
  else if (code === "id") body = [s(0, h / 2, "#e2231a", "a"), s(h / 2, h / 2, "#fff", "b")];
  else if (code === "cn")
    body = [
      s(0, h, "#de2910", "a"),
      star(w * 0.17, h * 0.27, h * 0.17, "#ffde00", "b"),
      ...[[0.33, 0.1], [0.4, 0.2], [0.4, 0.35], [0.33, 0.45]].map(([sx, sy], i) => star(w * sx, h * sy, h * 0.055, "#ffde00", `s${i}`)),
    ];
  else if (code === "my")
    body = [
      ...Array.from({ length: 14 }).map((_, i) => s((h / 14) * i, h / 14, i % 2 ? "#fff" : "#cc0001", `r${i}`)),
      <rect key="c" x={0} y={0} width={w * 0.5} height={(h / 14) * 8} fill="#010066" />,
      <circle key="m1" cx={w * 0.19} cy={h * 0.29} r={h * 0.19} fill="#fc0" />,
      <circle key="m2" cx={w * 0.225} cy={h * 0.29} r={h * 0.16} fill="#010066" />,
      star(w * 0.37, h * 0.29, h * 0.12, "#fc0", "st"),
    ];
  else if (code === "us")
    body = [
      ...Array.from({ length: 13 }).map((_, i) => s((h / 13) * i, h / 13, i % 2 ? "#fff" : "#b22234", `r${i}`)),
      <rect key="c" x={0} y={0} width={w * 0.42} height={(h / 13) * 7} fill="#3c3b6e" />,
    ];
  else if (code === "cu")
    body = [
      ...Array.from({ length: 5 }).map((_, i) => s((h / 5) * i, h / 5, i % 2 ? "#fff" : "#002a8f", `r${i}`)),
      <polygon key="t" points={`0,0 ${h * 0.87},${h / 2} 0,${h}`} fill="#cf142b" />,
      star(h * 0.3, h / 2, h * 0.14, "#fff", "st"),
    ];
  else body = [s(0, h, "#5b92e5", "a"), <circle key="g" cx={w / 2} cy={h / 2} r={h * 0.3} fill="none" stroke="#fff" strokeWidth={4} />];
  return (
    <g>
      <clipPath id={`fl-${code}-${w}`}>
        <rect x={0} y={0} width={w} height={h} rx={6} />
      </clipPath>
      <g clipPath={`url(#fl-${code}-${w})`}>{body}</g>
      <rect x={0} y={0} width={w} height={h} rx={6} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={3} />
    </g>
  );
};

// ---------- 6. reaksi dunia: tiap negara bicara bergantian, Indonesia terakhir dan pelan ----------
export const WorldReact: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const b0 = at(p.beats?.[0], 10);
  const b1 = at(p.beats?.[1], b0 + 70);
  const b2 = at(p.beats?.[2], b1 + 70);
  const labels = (p.texts?.labels ?? "RUSIA,CHINA,MALAYSIA,INDONESIA").split(",");
  const codes: FlagCode[] = ["ru", "cn", "my", "id"];
  const xs = [130, 360, 600, 835];
  const shirts = ["#3b4a6b", "#7a2b2b", "#24476e", "#f2f2f2"];
  const talk = (f0: number, f1: number) => frame >= f0 && frame < f1;
  const people = xs.map((x, i) => {
    const pop = sp(4 + i * 5, 13);
    const speakF = i < 2 ? b0 : i === 2 ? b1 : b2;
    const loud = i < 3 && frame >= speakF;
    const fist = i === 2 && frame >= b1 ? 150 + Math.sin(frame / 4) * 10 : loud ? 40 + Math.sin(frame / 5 + i) * 18 : 10;
    const id = i === 3;
    const shrink = id ? sp(b2, 12) : 0;
    const sc = 1.6 * (1 - shrink * 0.12);
    return (
      <g key={i} opacity={pop} transform={`translate(0, ${(1 - pop) * 80})`}>
        <Human x={x} y={G - 150} s={sc} shirt={shirts[i]} tie={!id} hat={id ? "peci" : "none"} frame={frame} seed={i * 5 + 2}
          armL={id ? 14 + shrink * 20 : 10} armR={fist} />
        {/* papan bendera di depan podium */}
        <rect x={x - 90} y={G - 150} width={180} height={150} rx={14} fill="#2a2a2a" />
        <g transform={`translate(${x - 72}, ${G - 132})`}>
          <Flag code={codes[i]} w={144} h={92} />
        </g>
        <Txt x={x} y={G - 14} size={fitSize(labels[i] ?? "", 168, 26)} fill="#fff">
          {labels[i] ?? ""}
        </Txt>
        {/* gerak "bicara" */}
        {loud && talk(speakF, speakF + 40) ? (
          <g opacity={interpolate(frame - speakF, [0, 40], [1, 0], clamp)}>
            {[0, 1].map((k) => (
              <path key={k} d={`M${x + 50 + k * 18},${G - 430} q14,18 0,36`} stroke="#fff" strokeWidth={5} fill="none" strokeLinecap="round" />
            ))}
          </g>
        ) : null}
      </g>
    );
  });
  const a0 = sp(b0, 12);
  const a1 = sp(b1, 12);
  const a2 = sp(b2, 12);
  const sweat = frame >= b2 ? ((frame - b2) % 34) / 34 : 0;
  return (
    <Tall>
      <Floor />
      {/* layar besar di belakang: target serangan */}
      <g opacity={sp(0, 14)}>
        <rect x={300} y={40} width={360} height={150} rx={16} fill="#1b1b1b" stroke="#444" strokeWidth={4} />
        <g transform="translate(320, 62)">
          <Flag code="us" w={150} h={106} />
        </g>
        <path d="M486,115 l30,0 m-12,-12 l12,12 l-12,12" stroke={C.neon} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <g transform="translate(524, 62)">
          <Flag code="cu" w={116} h={106} />
        </g>
        <Txt x={480} y={236} size={30} fill="rgba(255,255,255,0.75)">
          {p.texts?.title ?? "AS SERANG KUBA"}
        </Txt>
      </g>
      {people}
      <g transform="translate(245,410) scale(1.4) translate(-245,-410)">
        <Bubble x={245} y={410} text={p.texts?.left ?? "HUKUM RIMBA!"} a={a0} />
      </g>
      <g transform="translate(600,322) scale(1.4) translate(-600,-322)">
        <Bubble x={600} y={322} text={p.texts?.mid ?? "KAMI MENGECAM!"} a={a1} />
      </g>
      {/* Indonesia: gelembung kecil abu-abu, pelan */}
      <g opacity={a2} transform={`translate(790, 450) scale(${(0.6 + 0.4 * a2) * 1.15})`}>
        <rect x={-170} y={-38} width={340} height={64} rx={22} fill="#d8d8d8" />
        <path d="M30,24 L58,24 L44,50 Z" fill="#d8d8d8" />
        <text x={0} y={6} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill="#555">
          {p.texts?.right ?? "mencermati..."}
        </text>
      </g>
      {a2 > 0 ? (
        <path d={`M${880},${G - 150 - 330} q10,18 0,28 q-10,-10 0,-28 Z`} fill="#8fd3ff" opacity={a2 * (1 - sweat)} transform={`translate(0, ${sweat * 40})`} />
      ) : null}
    </Tall>
  );
};

// ---------- 7. lantang ke negara kecil, berbisik halus ke raksasa ----------
export const LoudSoft: React.FC<{ p: P }> = ({ p }) => {
  const { frame, fps, at, sp } = useT(p.start);
  const b0 = at(p.beats?.[0], 20);
  const b1 = at(p.beats?.[1], b0 + 30);
  const b2 = at(p.beats?.[2], b1 + 50);
  const swap = interpolate(frame, [b1 - 6, b1 + 14], [0, 1], { ...clamp, easing: ease });
  const shout = frame >= b0 && frame < b1 ? sp(b0, 9) : 0;
  const cower = sp(b1, 12);
  const s = 1.8 - cower * 0.35;
  const meX = 250;
  const armR = interpolate(cower, [0, 1], [92, 18]);
  // tangan kanan (rumus Human: bahu (25,-138), siku 32, lengan bawah 30)
  const r = (d: number) => (d * Math.PI) / 180;
  const ex = 25 + Math.sin(r(armR)) * 32;
  const ey = -138 + Math.cos(r(armR)) * 32;
  const hx = meX + (ex + Math.sin(r(armR * 1.2 + 6)) * 30) * s;
  const hy = G + (ey + Math.cos(r(armR * 1.2 + 6)) * 30) * s;
  const megaO = 1 - cower;
  const small = 1 - swap;
  const bigIn = sp(b1 - 4, 15);
  const giantX = interpolate(bigIn, [0, 1], [1250, 700]);
  const quake = frame >= b1 && frame < b1 + 10 ? Math.sin(frame * 3) * 6 : 0;
  const soft = sp(b2, 12);
  return (
    <Tall>
      <g transform={`translate(${quake}, 0)`}>
        <Floor />
        {/* negara kecil */}
        <g opacity={small} transform={`translate(${(1 - small) * 300}, 0)`}>
          <Human x={720} y={G} s={1.05} shirt="#6b8f3a" frame={frame} seed={3} armL={30 + shout * 40} armR={30 + shout * 40} />
          <Label x={720} y={G - 270} text={p.texts?.small ?? "NEGARA KECIL"} a={sp(6)} size={32} dark />
        </g>
        {/* raksasa */}
        <g opacity={bigIn}>
          <Human x={giantX} y={G} s={3.6} shirt="#1f2a44" tie frame={frame} seed={8} armL={14} armR={14} />
          <Label x={giantX} y={210} text={p.texts?.big ?? "AMERIKA"} a={bigIn} size={46} dark />
        </g>
        {/* saya (Indonesia) */}
        <Human x={meX} y={G} s={s} shirt="#e2231a" hat="peci" frame={frame} seed={11} armR={armR} armL={8 + cower * 30} />
        <Label x={meX} y={G + 60} text={p.texts?.me ?? "INDONESIA"} a={sp(2)} size={34} />
        {/* toa */}
        <g opacity={megaO} transform={`translate(${hx}, ${hy}) rotate(${-4 + shout * -6})`}>
          <path d="M-6,-14 L60,-44 L60,44 L-6,14 Z" fill="#f4f4f4" stroke="#141414" strokeWidth={5} strokeLinejoin="round" />
          <rect x={-22} y={-14} width={20} height={28} rx={6} fill="#141414" />
        </g>
        {shout > 0
          ? [0, 1, 2].map((k) => {
              const t = (((frame - b0) / fps) * 2 + k / 3) % 1;
              return (
                <path key={k} d={`M${hx + 80 + t * 160},${hy - 60 - t * 30} q${30 + t * 20},${60 + t * 30} 0,${120 + t * 60}`} stroke={C.neon} strokeWidth={9} fill="none" strokeLinecap="round" opacity={(1 - t) * shout} />
              );
            })
          : null}
        <Bubble x={430} y={470} text={p.texts?.loud ?? "LANTANG!"} a={shout} dark />
        {/* bisikan halus */}
        <g opacity={soft} transform={`translate(${meX + 230}, ${G - 440}) scale(${(0.6 + 0.4 * soft) * 1.45})`}>
          <rect x={-150} y={-36} width={300} height={60} rx={24} fill="#f4f4f4" />
          <circle cx={-110} cy={46} r={10} fill="#f4f4f4" />
          <circle cx={-130} cy={70} r={6} fill="#f4f4f4" />
          <text x={0} y={6} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={28} fill="#777">
            {p.texts?.soft ?? "...kata paling halus"}
          </text>
        </g>
        {soft > 0 ? (
          <path d={`M${meX + 36},${G - 330} q10,18 0,28 q-10,-10 0,-28 Z`} fill="#8fd3ff" opacity={soft} transform={`translate(0, ${((frame - b2) % 30) * 1.1})`} />
        ) : null}
      </g>
    </Tall>
  );
};

// ---------- masjid (gambar) ----------
const Mosque: React.FC<{ x: number; s?: number; o?: number }> = ({ x, s = 1, o = 1 }) => (
  <g transform={`translate(${x}, ${G}) scale(${s})`} opacity={o}>
    {/* menara */}
    <rect x={190} y={-470} width={46} height={470} fill="#efe7d8" />
    <rect x={182} y={-400} width={62} height={14} rx={4} fill="#2f8f6a" />
    <path d="M190,-470 L213,-540 L236,-470 Z" fill="#2f8f6a" />
    {/* bangunan */}
    <rect x={-170} y={-250} width={340} height={250} fill="#f4efe4" />
    <rect x={-185} y={-262} width={370} height={20} rx={6} fill="#e0d6c2" />
    {/* kubah */}
    <path d="M-120,-262 C-120,-400 120,-400 120,-262 Z" fill="#2f8f6a" />
    <rect x={-3} y={-400} width={6} height={36} fill="#e0b040" />
    <circle cx={0} cy={-410} r={13} fill="#e0b040" />
    <circle cx={5} cy={-413} r={11} fill="#f4efe4" />
    {/* pintu + jendela lengkung */}
    <path d="M-42,0 L-42,-110 C-42,-160 42,-160 42,-110 L42,0 Z" fill="#2a5d4a" />
    {[-115, 115].map((wx) => (
      <path key={wx} d={`M${wx - 24},-70 L${wx - 24},-150 C${wx - 24},-185 ${wx + 24},-185 ${wx + 24},-150 L${wx + 24},-70 Z`} fill="#8fc7b0" />
    ))}
  </g>
);
const Box: React.FC<{ x: number; y: number; s?: number; o?: number; c?: string }> = ({ x, y, s = 1, o = 1, c = "#c9935a" }) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={o}>
    <rect x={-30} y={-46} width={60} height={46} rx={4} fill={c} />
    <rect x={-30} y={-46} width={60} height={10} fill="rgba(0,0,0,0.15)" />
    <rect x={-5} y={-46} width={10} height={46} fill="rgba(255,255,255,0.35)" />
  </g>
);

// ---------- 8. warga berkumpul di masjid, lalu saling bantu ----------
export const MosqueGather: React.FC<{ p: P }> = ({ p }) => {
  const { frame, fps, at, sp } = useT(p.start);
  const b0 = at(p.beats?.[0], 30);
  const b1 = at(p.beats?.[1], b0 + 50);
  const walkers = [
    { from: -120, to: 150, hat: "peci" as const, shirt: "#f2f2f2" },
    { from: -260, to: 300, hat: "hijab" as const, shirt: "#e8d9c4", hair: "#b41e27" },
    { from: 1080, to: 680, hat: "peci" as const, shirt: "#2f6d5a" },
    { from: 1220, to: 830, hat: "none" as const, shirt: "#3a5a8a" },
  ];
  const k = interpolate(frame, [0, Math.max(10, b0)], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const help = sp(b1, 13);
  // kotak bantuan berpindah dari orang ke-3 ke orang ke-4
  const boxX = interpolate(help, [0, 1], [700, 812]);
  const boxY = G - 150 - Math.sin(help * Math.PI) * 60;
  return (
    <Tall>
      <Floor />
      <Mosque x={480} s={1.25} o={sp(0, 16)} />
      {walkers.map((w, i) => {
        const x = interpolate(k, [0, 1], [w.from, w.to]);
        const moving = k < 1;
        const giver = i === 2 && frame >= b1;
        const taker = i === 3 && frame >= b1;
        return (
          <Human key={i} x={x} y={G} s={1.7} hat={w.hat} shirt={w.shirt} hair={w.hair} frame={frame} seed={i * 7}
            walk={moving ? (frame / fps) * 8 + i : undefined}
            armR={giver ? 70 * (1 - help) + 10 : 8} armL={taker ? 20 + 50 * help : 8} />
        );
      })}
      {frame >= b1 - 2 ? (
        <g>
          <Box x={boxX} y={boxY + 46} s={1.3} />
          {help > 0.8 ? <Heart x={760} y={G - 470 - ((frame - b1) % 40) * 1.5} s={3} o={1 - ((frame - b1) % 40) / 40} /> : null}
        </g>
      ) : null}
      <Label x={250} y={170} text={p.texts?.gather ?? "TEMPAT BERKUMPUL"} a={sp(b0, 12)} size={44} dark />
      <Label x={700} y={260} text={p.texts?.help ?? "SALING BANTU"} a={help} size={44} />
    </Tall>
  );
};

// ---------- 9. masjid & pesantren produksi → KDKMP distribusi → mustahik ----------
export const MosqueCoop: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const b0 = at(p.beats?.[0], 20);
  const b1 = at(p.beats?.[1], b0 + 70);
  const b2 = at(p.beats?.[2], b1 + 60);
  const nBox = Math.min(4, Math.max(0, Math.floor((frame - b0 + 8) / 8)));
  const drive = interpolate(frame, [b1 - 4, b1 + 34], [0, 1], { ...clamp, easing: ease });
  const truckX = interpolate(drive, [0, 1], [250, 620]);
  const loaded = frame >= b1 - 4;
  const give = sp(b2, 12);
  const pack = frame >= b0 && frame < b1 ? Math.sin(frame / 3) * 20 : 0;
  return (
    <Tall>
      <Floor />
      <Mosque x={170} s={0.85} o={sp(0, 16)} />
      <Label x={190} y={360} text={p.texts?.left ?? "MASJID & PESANTREN"} a={sp(4)} size={34} dark />
      {/* toko KDKMP */}
      <g opacity={sp(6, 16)}>
        <rect x={640} y={720} width={300} height={290} fill="#f4efe4" />
        {Array.from({ length: 6 }).map((_, i) => (
          <path key={i} d={`M${630 + i * 53.3},700 l53.3,0 l0,46 q-26.6,22 -53.3,0 Z`} fill={i % 2 ? "#fff" : C.neon} />
        ))}
        <rect x={660} y={640} width={260} height={62} rx={10} fill="#141414" />
        <Txt x={790} y={685} size={40} fill="#fff">
          {p.texts?.store ?? "KDKMP"}
        </Txt>
        <rect x={680} y={800} width={110} height={210} fill="#8fc7b0" />
        <rect x={810} y={790} width={110} height={80} fill="#c9e3d8" />
      </g>
      {/* pekerja mengemas + tumpukan produksi */}
      <Human x={440} y={G} s={1.5} shirt="#2f6d5a" hat="peci" frame={frame} seed={4} armR={50 + pack} armL={50 - pack} />
      <rect x={300} y={G - 70} width={90} height={70} rx={6} fill="#6b4a32" />
      {!loaded
        ? Array.from({ length: nBox }).map((_, i) => <Box key={i} x={318 + (i % 2) * 54} y={G - 70 - Math.floor(i / 2) * 46} s={0.85} />)
        : null}
      <Label x={380} y={560} text={p.texts?.prod ?? "PRODUKSI"} a={frame < b1 ? sp(b0, 12) : 1 - drive} size={40} />
      {/* mobil bak */}
      {loaded ? (
        <g transform={`translate(${truckX}, ${G})`}>
          <rect x={-120} y={-90} width={150} height={60} rx={6} fill="#3a5a8a" />
          <rect x={30} y={-120} width={80} height={90} rx={14} fill={C.neon} />
          <rect x={50} y={-110} width={46} height={36} rx={6} fill="#c9e3d8" />
          {[0, 1, 2].map((i) => <Box key={i} x={-90 + i * 50} y={-90} s={0.8} />)}
          {[-80, 70].map((wx) => (
            <g key={wx}>
              <circle cx={wx} cy={-24} r={24} fill="#1d1d1d" />
              <circle cx={wx} cy={-24} r={9} fill="#9aa3ab" />
            </g>
          ))}
        </g>
      ) : null}
      <Label x={560} y={460} text={p.texts?.dist ?? "DISTRIBUSI"} a={sp(b1, 12) * (1 - give * 0.0)} size={40} dark />
      {/* mustahik menerima */}
      <g opacity={sp(b2 - 6, 12)}>
        <Human x={880} y={G} s={1.5} hat="hijab" hair="#6b4a8a" shirt="#e8d9c4" frame={frame} seed={9} armL={20 + give * 60} />
        {give > 0.3 ? <Box x={840} y={G - 150} s={0.9} o={give} /> : null}
        {give > 0.8 ? <Heart x={880} y={G - 380 - ((frame - b2) % 40) * 1.4} s={2.6} o={1 - ((frame - b2) % 40) / 40} /> : null}
      </g>
      <Label x={820} y={560} text={p.texts?.who ?? "MUSTAHIK"} a={give} size={38} />
    </Tall>
  );
};

// ---------- 10. kios di serambi masjid, tertata rapi, ibadah tetap tenang ----------
export const MosqueKiosk: React.FC<{ p: P }> = ({ p }) => {
  const { frame, at, sp } = useT(p.start);
  const b0 = at(p.beats?.[0], 20);
  const b1 = at(p.beats?.[1], b0 + 60);
  const b2 = at(p.beats?.[2], b1 + 60);
  const build = interpolate(frame, [b0 - 6, b0 + 24], [0, 1], { ...clamp, easing: ease });
  const goods = sp(b0 + 24, 12);
  const tidy = sp(b1, 12);
  const calm = sp(b2, 12);
  const glow = 0.5 + Math.sin(frame / 12) * 0.2;
  return (
    <Tall>
      <Floor />
      <Mosque x={640} s={1.2} o={sp(0, 16)} />
      {/* kios: tiang tumbuh, atap turun */}
      <g>
        {[90, 330].map((px) => (
          <rect key={px} x={px} y={G - 300 * build} width={14} height={300 * build} fill="#6b4a32" />
        ))}
        <g opacity={build} transform={`translate(0, ${(1 - build) * -80})`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <path key={i} d={`M${70 + i * 60},${G - 330} l60,0 l0,42 q-30,20 -60,0 Z`} fill={i % 2 ? "#fff" : C.neon} />
          ))}
          <rect x={60} y={G - 350} width={310} height={24} rx={6} fill="#141414" />
        </g>
        <rect x={100} y={G - 120} width={240} height={120} fill="#c9935a" opacity={build} />
        <g opacity={goods}>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={118 + i * 56} y={G - 160 - (1 - goods) * 30} width={40} height={40} rx={6} fill={["#e0b040", "#2f8f6a", "#b41e27", "#3a5a8a"][i]} />
          ))}
        </g>
        <Human x={220} y={G - 120} s={1.0} shirt="#2f6d5a" hat="peci" frame={frame} seed={6} armR={20} armL={20} />
      </g>
      <Label x={215} y={560} text={p.texts?.kiosk ?? "KIOS WARGA"} a={sp(b0 + 6, 12)} size={38} dark />
      {/* pembatas rapi */}
      <g opacity={tidy}>
        <line x1={420} y1={G} x2={420} y2={G - 220 * tidy} stroke="#fff" strokeWidth={8} strokeDasharray="22 16" />
        <Check x={420} y={G - 260} s={1.6} a={tidy} />
      </g>
      <Label x={420} y={460} text={p.texts?.tidy ?? "TERTATA RAPI"} a={tidy} size={40} />
      {/* ibadah tetap tenang */}
      <g opacity={calm}>
        <circle cx={640} cy={G - 60} r={120} fill="#fff6d6" opacity={glow * calm} />
        <Human x={640} y={G} s={1.1} seated shirt="#f2f2f2" hat="peci" frame={frame} seed={12} armL={30} armR={30} />
      </g>
      <Label x={700} y={300} text={p.texts?.calm ?? "IBADAH TETAP TENANG"} a={calm} size={40} dark />
    </Tall>
  );
};

export const SCENES3 = {
  "mosque-gather": MosqueGather,
  "mosque-coop": MosqueCoop,
  "mosque-kiosk": MosqueKiosk,
  "world-react": WorldReact,
  "loud-soft": LoudSoft,
  "leaked-list": LeakedList,
  "midnight-meeting": MidnightMeeting,
  "data-edit": DataEdit,
  "staff-order": StaffOrder,
  "knock-ignored": KnockIgnored,
} as const;
