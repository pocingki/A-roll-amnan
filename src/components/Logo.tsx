import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { SAFE } from "../theme";

// Logo channel di tengah atas, tepat di bawah tab TikTok ("Mengikuti / Untuk Anda").
// Bawah logo = batas atas konten (SAFE.top). Tampil sepanjang video.
export const Logo: React.FC<{ src: string; height: number }> = ({ src, height }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <Img
      src={staticFile(src)}
      style={{
        position: "absolute",
        top: SAFE.top - 12 - height,
        left: "50%",
        height,
        transform: "translateX(-50%)",
        filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.85)) drop-shadow(0 0 18px rgba(0,0,0,0.6))",
      }}
    />
  </AbsoluteFill>
);
