import React from "react";
import { AbsoluteFill } from "remotion";

// butiran kertas halus + bayangan tepi (gaya editorial)
export const PaperGrain: React.FC = () => (
  <>
    <AbsoluteFill
      style={{
        opacity: 0.35,
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(0,0,0,0.035) 0px, rgba(0,0,0,0.035) 1px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, transparent 1px, transparent 4px)",
      }}
    />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(255,255,255,0.35) 0%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.22) 100%)" }} />
  </>
);

