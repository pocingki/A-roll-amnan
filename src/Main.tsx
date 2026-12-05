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
import { SAFE, sec } from "./theme";
import { SafeZones } from "./components/SafeZones";

const PUNCH_FRAMES = 5;

const zoomAt = (t: number, fps: number, zooms: Zoom[]) => {
  const z = zooms.find((z) => t >= z.start && t < z.end);
  if (!z) return 1;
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
      <PersonLayer person={p.person} headWidth={p.headWidth} />
    </AbsoluteFill>
  );
};

export const Main: React.FC<RenderProps> = (p) => {
  const { fps, durationInFrames } = useVideoConfig();
  const box = personBox(p.person, p.headWidth);
  // subtitle tepat di atas kepala (di luar zona caption/profil TikTok di bawah)
  const captionTop = Math.max(SAFE.top + 330, box.headTopPx - 130);
  const graphicsBottom = captionTop - 16; // grafik atas berhenti sebelum subtitle

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <Stage p={p} faceY={box.faceY} areaBottom={graphicsBottom} />

      {p.headlines.map((h, i) => (
        <Sequence key={`h${i}`} from={sec(h.start, fps)} durationInFrames={Math.max(1, sec(h.end - h.start, fps))} layout="none">
          <Headline h={h} />
        </Sequence>
      ))}

      {p.stepTracker ? (
        <Sequence from={sec(p.stepTracker.start, fps)} durationInFrames={Math.max(1, sec(p.stepTracker.end - p.stepTracker.start, fps))} layout="none">
          <StepTracker st={p.stepTracker} offset={p.stepTracker.start} />
        </Sequence>
      ) : null}

      {p.broll.map((b, i) => (
        <Sequence key={`b${i}`} from={sec(b.start, fps)} durationInFrames={Math.max(1, sec(b.end - b.start, fps))}>
          <BrollScene b={b} areaBottom={graphicsBottom} />
        </Sequence>
      ))}

      {p.cta ? (
        <Sequence from={sec(p.cta.start, fps)} durationInFrames={Math.max(1, sec(p.cta.end - p.cta.start, fps))} layout="none">
          <Cta cta={p.cta} />
        </Sequence>
      ) : null}

      {(p.cutaways ?? []).map((c, i) => (
        <Sequence key={`c${i}`} from={sec(c.start, fps)} durationInFrames={Math.max(1, sec(c.end - c.start, fps))}>
          <CutawayScene cw={c} />
        </Sequence>
      ))}

      {p.captions.enabled ? <Captions words={p.words} broll={p.broll} cutaways={p.cutaways ?? []} top={captionTop} /> : null}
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
            const duck = interpolate(distToSpeech(t, p.sentences), [0, 0.35], [0.55, 1], { extrapolateRight: "clamp" });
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
