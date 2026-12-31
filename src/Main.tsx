import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { RenderProps, Sentence, Zoom } from "./types";
import { Backgrounds } from "./components/Backgrounds";
import { PersonLayer } from "./components/PersonLayer";
import { Captions } from "./components/Captions";
import { Headline } from "./components/Headline";
import { StepTracker } from "./components/StepTracker";
import { Cta, ProgressBar } from "./components/Extras";
import { BrollScene } from "./broll/Scene";
import { CutawayScene } from "./components/Cutaway";
import { personBox } from "./layout";
import { SAFE, applyPalette, applyStyle, sec } from "./theme";
import { StickerLayer } from "./components/Sticker";
import { SafeZones } from "./components/SafeZones";
import { PillBar, PILL_H } from "./components/Pill";
import { Logo } from "./components/Logo";
import { HookText } from "./components/HookText";

const PUNCH_FRAMES = 5;

const zoomAt = (t: number, fps: number, zooms: Zoom[]) => {
  const z = zooms.find((z) => t >= z.start && t < z.end);
  if (!z) return 1;
  if (z.from !== undefined) {
    // punch-in hook: langsung `from` di frame pertama, lalu halus kembali ke `scale`
    return interpolate(t, [z.start, z.end], [z.from, z.scale], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) });
  }
  const opts = { extrapolateRight: "clamp" as const, easing: Easing.out(Easing.cubic) };
  const punchIn = interpolate((t - z.start) * fps, [0, PUNCH_FRAMES], [1, z.scale], opts);
  const punchOut = interpolate((z.end - t) * fps, [0, PUNCH_FRAMES], [1, z.scale], opts);
  return Math.min(punchIn, punchOut);
};

// Jarak (detik) dari waktu t ke kalimat terdekat; 0 bila sedang bicara.
const distToSpeech = (t: number, sentences: Sentence[]) => {
  let d = Infinity;
  for (const s of sentences) {
    if (t >= s.s && t <= s.e) return 0;
    d = Math.min(d, Math.abs(t - s.s), Math.abs(t - s.e));
  }
  return d;
};

// Latar + badan ikut zoom bersama (seperti kamera mendekat ke wajah).
const Stage: React.FC<{ p: RenderProps; faceY: number; areaBottom: number }> = ({ p, faceY, areaBottom }) => {
  const busy = [
    ...p.broll.map((b) => ({ start: b.start, end: b.end })),
    ...p.headlines.map((h) => ({ start: h.start, end: h.end })),
    ...(p.stepTracker ? [{ start: p.stepTracker.start, end: p.stepTracker.end }] : []),
  ];
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const drift = interpolate(frame, [0, durationInFrames], [1, 1.03]);
  const scale = drift * zoomAt(frame / fps, fps, p.zooms);
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})`, transformOrigin: `540px ${faceY}px`, overflow: "hidden" }}>
      <Backgrounds
        items={p.backgrounds}
        fallback={p.defaultBackground}
        area={{ top: SAFE.top, bottom: areaBottom, left: SAFE.left, right: SAFE.right }}
        busy={busy}
      />
      {p.person ? <PersonLayer person={p.person} headWidth={p.headWidth} /> : null}
    </AbsoluteFill>
  );
};

// transisi singkat di sambungan klip (jump cut) yang tidak tertutup cutaway: zoom-blur + kilat tipis
const CutFx: React.FC<{ cuts: number[]; children: React.ReactNode }> = ({ cuts, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const R = 5; // frame sebelum/sesudah sambungan
  let k = 0;
  for (const c of cuts) {
    const d = Math.abs(frame - c * fps);
    if (d < R) k = Math.max(k, 1 - d / R);
  }
  if (k <= 0) return <>{children}</>;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ filter: `blur(${14 * k}px) brightness(${1 + 0.35 * k})`, transform: `scale(${1 + 0.08 * k})` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff", opacity: 0.35 * k * k, mixBlendMode: "screen" }} />
    </AbsoluteFill>
  );
};

const Shift: React.FC<{ y: number; children: React.ReactNode }> = ({ y, children }) =>
  y ? <AbsoluteFill style={{ transform: `translateY(${y}px)` }}>{children}</AbsoluteFill> : <>{children}</>;

export const Main: React.FC<RenderProps> = (p) => {
  applyPalette(p.palette); // harus sebelum komponen lain membaca warna C
  applyStyle(p.style);
  const { fps, durationInFrames } = useVideoConfig();
  const box = p.person ? personBox(p.person, p.headWidth) : null;
  // subtitle tepat di atas kepala (di luar zona caption/profil TikTok di bawah);
  // mode VO: tidak ada badan → grafik memakai hampir seluruh tinggi aman, subtitle di bawahnya
  const captionTop = box ? Math.max(SAFE.top + 330, box.headTopPx - 130) : SAFE.bottom - 110;
  // pill di atas menggeser grafik ke bawah selama pill tampil
  const pills = p.pills ?? [];
  const pillShift = (t: number) => (pills.some((x) => t >= x.start && t < x.end) ? PILL_H : 0);
  const graphicsBottom = captionTop - 16; // grafik atas berhenti sebelum subtitle
  const faceY = box ? box.faceY : 900;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <CutFx cuts={p.cutFx ?? []}>
        <Stage p={p} faceY={faceY} areaBottom={graphicsBottom} />
      </CutFx>

      {p.headlines.map((h, i) => (
        <Sequence key={`h${i}`} from={sec(h.start, fps)} durationInFrames={Math.max(1, sec(h.end, fps) - sec(h.start, fps))} layout="none">
          <Shift y={pillShift(h.start)}><Headline h={h} /></Shift>
        </Sequence>
      ))}

      {p.stepTracker ? (
        <Sequence from={sec(p.stepTracker.start, fps)} durationInFrames={Math.max(1, sec(p.stepTracker.end, fps) - sec(p.stepTracker.start, fps))} layout="none">
          <Shift y={pillShift(p.stepTracker.start)}><StepTracker st={p.stepTracker} offset={p.stepTracker.start} /></Shift>
        </Sequence>
      ) : null}

      {p.broll.map((b, i) => (
        <Sequence key={`b${i}`} from={sec(b.start, fps)} durationInFrames={Math.max(1, sec(b.end, fps) - sec(b.start, fps))}>
          <BrollScene b={b} areaBottom={graphicsBottom} topOffset={pillShift(b.start)} centered={!p.person} />
        </Sequence>
      ))}

      {p.cta ? (
        <Sequence from={sec(p.cta.start, fps)} durationInFrames={Math.max(1, sec(p.cta.end, fps) - sec(p.cta.start, fps))} layout="none">
          <Cta cta={p.cta} />
        </Sequence>
      ) : null}

      {(p.stickers ?? []).map((s, i) => (
        <Sequence key={`st${i}`} from={sec(s.start, fps)} durationInFrames={Math.max(1, sec(s.end, fps) - sec(s.start, fps))} layout="none">
          <StickerLayer s={s} i={i} />
        </Sequence>
      ))}

      {(p.cutaways ?? []).map((c, i) => (
        <Sequence key={`c${i}`} from={sec(c.start, fps)} durationInFrames={Math.max(1, sec(c.end, fps) - sec(c.start, fps))}>
          <CutawayScene cw={c} />
        </Sequence>
      ))}

      {/* pill rubrik tetap di atas cutaway */}
      {pills.map((x, i) => (
        <Sequence key={`p${i}`} from={sec(x.start, fps)} durationInFrames={Math.max(1, sec(x.end, fps) - sec(x.start, fps))} layout="none">
          <PillBar pill={x} />
        </Sequence>
      ))}

      {p.captions.enabled ? <Captions words={p.words} broll={p.broll} cutaways={p.cutaways ?? []} top={captionTop} hideUntil={p.hook ? p.hook.end : 0} /> : null}
      {p.logo ? (
        <Sequence from={sec(p.logoFrom ?? 0, fps)} layout="none">
          <Logo src={p.logo.src} height={p.logo.height} />
        </Sequence>
      ) : null}

      {p.hook ? (
        <Sequence from={0} durationInFrames={Math.max(1, sec(p.hook.end, fps))} layout="none">
          <HookText text={p.hook.text} end={p.hook.end} bottom={graphicsBottom} />
        </Sequence>
      ) : null}
      {p.progressBar ? <ProgressBar /> : null}
      {p.showSafeZones ? <SafeZones /> : null}

      {/* ---- audio ---- */}
      <Audio src={staticFile(p.voice)} />
      {p.music ? (
        <Audio
          src={staticFile(p.music.src)}
          loop
          volume={(f) => {
            const t = f / fps;
            const fade = Math.min(
              interpolate(f, [0, fps], [0, 1], { extrapolateRight: "clamp" }),
              interpolate(f, [durationInFrames - fps * 2, durationInFrames], [1, 0], { extrapolateLeft: "clamp" }),
            );
            const duck = interpolate(distToSpeech(t, p.sentences), [0, 0.35], [p.person ? 0.55 : 0.4, 1], { extrapolateRight: "clamp" });
            return p.music!.volume * fade * duck;
          }}
        />
      ) : null}
      {p.sfx.map((s, i) => (
        <Sequence key={`s${i}`} from={Math.max(0, sec(s.start, fps))} layout="none">
          <Audio src={staticFile(s.src)} volume={s.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
