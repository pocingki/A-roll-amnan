import React from "react";
import { Composition } from "remotion";
import { Main } from "./Main";
import type { RenderProps } from "./types";

// Props asli datang dari public/work/<job>/props.json (dibuat pipeline/run.py).
const defaults: RenderProps = {
  fps: 30,
  width: 1080,
  height: 1920,
  durationInFrames: 150,
  voice: "work/demo/voice.wav",
  person: { src: "work/demo/fg.webm", width: 1440, height: 1440, headTop: 0.1, faceCx: 0.5, headW: 0.4 },
  headWidth: 0.4,
  backgrounds: [],
  cutaways: [],
  pills: [],
  defaultBackground: "spotlight",
  words: [],
  sentences: [],
  zooms: [],
  headlines: [],
  stepTracker: null,
  broll: [],
  cta: null,
  captions: { enabled: true },
  music: null,
  sfx: [],
  progressBar: true,
};

export const Root: React.FC = () => (
  <Composition
    id="Main"
    component={Main}
    defaultProps={defaults}
    fps={30}
    width={1080}
    height={1920}
    durationInFrames={150}
    calculateMetadata={({ props }) => ({
      durationInFrames: props.durationInFrames,
      fps: props.fps,
      width: props.width,
      height: props.height,
    })}
  />
);
