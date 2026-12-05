import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile } from "remotion";
import type { Person } from "../types";
import { personBox } from "../layout";

export const PersonLayer: React.FC<{ person: Person; headWidth: number }> = ({ person, headWidth }) => {
  const b = personBox(person, headWidth);
  return (
    <AbsoluteFill>
      {/* bayangan lembut di belakang badan supaya terpisah dari latar yang ramai */}
      <div
        style={{
          position: "absolute",
          left: b.left + b.width * 0.1,
          width: b.width * 0.8,
          top: b.headTopPx - 80,
          bottom: -200,
          borderRadius: "50% 50% 0 0",
          background: "radial-gradient(ellipse at 50% 40%, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 70%)",
          filter: "blur(30px)",
        }}
      />
      <OffthreadVideo
        src={staticFile(person.src)}
        transparent
        muted
        style={{ position: "absolute", left: b.left, top: b.top, width: b.width, height: b.height, maxWidth: "none" }}
      />
    </AbsoluteFill>
  );
};
