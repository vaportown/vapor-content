import React, { type ReactNode } from "react";
import { ease } from "./edit";

// Adjacent layers share a boundary. Set duration to zero for a straight
// cut or fade just one side to leave the background and captions in view.
export function Layer({ time, from = -Infinity, to = Infinity, duration = 0.32,
  fadeIn = duration, fadeOut = duration, keepCanvas = false, children }: {
  time: number; from?: number; to?: number; duration?: number; children: ReactNode;
  fadeIn?: number; fadeOut?: number; keepCanvas?: boolean;
}) {
  const enter = ease(time, from, fadeIn);
  const exit = ease(time, to - fadeOut, fadeOut);
  if (!enter || exit === 1) return null;
  // On sparse seeks Chrome can omit parts of a previously hidden SVG
  // group. Rebuild the vector layer at the requested frame. Keep WebGL
  // contexts mounted so their compiled programs and textures survive.
  return <div key={keepCanvas ? "canvas" : time} style={{
    position: "absolute", inset: 0, opacity: enter * (1 - exit),
    transform: "translateY(" + (18 * (1 - enter) - exit * 12) + "px)",
  }}>{children}</div>;
}

export function At({ x, y, children, opacity = 1, scale = 1, align = "center" }: {
  x: number; y: number; children: ReactNode; opacity?: number; scale?: number;
  align?: "left" | "center" | "right";
}) {
  if (opacity <= 0) return null;
  return <div style={{
    position: "absolute", left: x, top: y, opacity,
    transform: "translate(" + ({ left: 0, right: -100, center: -50 })[align] + "%, -50%) scale(" + scale + ")",
    transformOrigin: align + " center", whiteSpace: "nowrap", textAlign: align,
  }}>{children}</div>;
}
