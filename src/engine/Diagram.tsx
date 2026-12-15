import type { CSSProperties } from "react";
import { staticFile } from "remotion";
import { VAPOR_FONT_FAMILY } from "./tokens";

interface DiagramProps {
  name: string;
  width: number;
  height: number;
  label: string;
  cues?: Record<string, number>;
  theme?: "light" | "dark";
}

// Use the same SVG as the article. Each cue is a pure function of the current
// frame, so seeking and parallel renders land on the same drawing.
export function Diagram({ name, width, height, label, cues, theme = "dark" }: DiagramProps) {
  const dark = theme === "dark";
  const style: CSSProperties & Record<`--${string}`, string | number> = {
    "--font-mono": VAPOR_FONT_FAMILY,
    "--ink-dark": dark ? "#efede8" : "#171614",
    "--paper": dark ? "#23221f" : "#f3f2ee",
    "--accent": dark ? "#f2784b" : "#aa3910",
    "--ok": dark ? "#4cc38a" : "#16643d",
    "--warn": dark ? "#e6b34b" : "#7e4f00",
  };
  for (const [key, opacity] of Object.entries(cues ?? {})) {
    style[`--cue-${key}`] = Math.max(0, Math.min(1, opacity));
  }
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={style} role="img" aria-label={label}>
      <use href={staticFile(`diagrams/${name}.svg`) + "#drawing"} width={width} height={height} />
    </svg>
  );
}
