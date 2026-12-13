import React, { type ReactNode } from "react";
import { VAPOR_FONT_FAMILY } from "./tokens";

export const DISPLAY = '"Newsreader", Georgia, serif';
export const INK = "#f5f0df";
export const COPPER = "#ffb879";
export const ICE = "#86e0df";
export const QUIET = "#a8bfc0";

export const Label = ({ children, color = ICE, size = 31 }: {
  children: ReactNode; color?: string; size?: number;
}) => <div style={{
  fontFamily: VAPOR_FONT_FAMILY, fontSize: size, letterSpacing: ".018em",
  color, lineHeight: 1.35,
}}>{children}</div>;

export const Display = ({ children, size = 128, color = INK, italic = false }: {
  children: ReactNode; size?: number; color?: string; italic?: boolean;
}) => <div style={{
  fontFamily: DISPLAY, fontSize: size, lineHeight: 1.02, letterSpacing: "-.043em",
  fontWeight: 415, color, fontStyle: italic ? "italic" : "normal",
}}>{children}</div>;

// Artwork may bleed to the frame edge. The baseline of the text stays
// above the caption band even if a cue brings a second line into view.
export const SplitEditorialScene = ({ art, artSide = "right", children }: {
  art: ReactNode; artSide?: "left" | "right"; children: ReactNode;
}) => (
  <div style={{ position: "absolute", inset: 0 }}>
    <div style={{
      position: "absolute", left: artSide === "right" ? 830 : -60,
      top: -52, width: 1150, height: 1080, display: "grid", placeItems: "center",
    }}>{art}</div>
    <div style={{
      position: "absolute", top: 100, height: 770, width: 790,
      left: artSide === "right" ? 134 : 1030,
      display: "flex", flexDirection: "column", justifyContent: "center", gap: 32,
    }}>{children}</div>
  </div>
);
