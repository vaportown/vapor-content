import React from "react";

export const PAPER = "#f6f0df";
export const PEN = "#172e35";
export const OXIDE = "#b5441b";
export const TEAL = "#006c72";

export function Paper() {
  return <div style={{
    position: "absolute", inset: 0, backgroundColor: PAPER,
    backgroundImage: [
      "radial-gradient(ellipse at 45% 44%, transparent 45%, #d6bd8a35)",
      "radial-gradient(#29210f23 1.2px, transparent 1.5px)",
    ].join(","),
    backgroundSize: "cover, 24px 24px",
  }} />;
}

// Parameterized paths give strokes, moving points, and labels the same
// coordinate system. A partial path ends at the exact requested parameter.
export type Point = readonly [number, number];
export function trace(point: (u: number) => Point, steps = 160, end = 1) {
  const n = Math.max(1, Math.ceil(steps * end));
  let result = "";
  for (let i = 0; i <= n; i++) {
    const [x, y] = point(end * (i / n));
    result += (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2);
  }
  return result;
}

export function Mark({ at, color, amount, radius = 14, paper = false }: {
  at: Point; color: string; amount: number; radius?: number; paper?: boolean;
}) {
  if (amount <= 0) return null;
  const [x, y] = at;
  return <g transform={"translate(" + x + " " + y + ")"} opacity={amount}>
    <circle r={radius * (1.5 + 1.9 * amount)} stroke={color} strokeWidth="2"
      fill="none" opacity={1 - .8 * amount} />
    <circle r={radius} fill={color} stroke={paper ? PAPER : PEN} strokeWidth="4" />
  </g>;
}
