import React from "react";
import { AbsoluteFill } from "remotion";
import { SAFE } from "../theme";

// Overlay pemeriksaan: area yang tertutup UI TikTok (merah). Tidak dipakai di render final.
export const SafeZones: React.FC = () => {
  const red = "rgba(255,0,0,0.28)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: SAFE.top, background: red }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.bottom, bottom: 0, background: red }} />
      <div style={{ position: "absolute", right: 0, width: SAFE.right, top: SAFE.top, bottom: 0, background: red }} />
    </AbsoluteFill>
  );
};
