import React from "react";
import { trace, type Point } from "../../engine/Plot";
import { COPPER, DISPLAY, ICE, INK } from "../../engine/SplitEditorialScene";

export function Dial({ size, modulus, position, start = 0, conventional = false }: {
  size: number; modulus: number; position: number; start?: number; conventional?: boolean;
}) {
  const at = (i: number, radius: number): Point => {
    const angle = i * Math.PI * 2 / modulus;
    return [radius * Math.sin(angle), -radius * Math.cos(angle)];
  };
  const current = Math.round(position) % modulus;
  const tip = at(position, 203);
  return <svg style={{ display: "block" }} width={size} height={size} viewBox="-348 -348 696 696">
    {[212, 222, 307, 324].map((r, i) =>
      <circle key={r} r={r} fill="none" stroke={i > 1 ? COPPER : ICE} strokeWidth={i === 1 ? 2 : 1}
        strokeOpacity={i % 2 ? .65 : .35} />)}
    {Array.from({ length: modulus * 12 }, (_, i) => {
      const a = at(i / 12, 308);
      const b = at(i / 12, i % 12 ? 315 : 331);
      return <line key={i} stroke={COPPER} strokeOpacity={i % 12 ? .52 : 1}
        strokeWidth={i % 12 ? 1.6 : 4} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
    })}
    {Array.from({ length: modulus }, (_, i) => {
      const [x, y] = at(i, 264);
      const [cx, cy] = at(i, 216);
      return <g key={i}>
        <circle cx={cx} cy={cy} r={i === current ? 9 : 5} fill={i === current ? COPPER : ICE}/>
        <text x={x} y={y + 23} fontFamily={DISPLAY} fill={current === i ? COPPER : INK}
          textAnchor="middle" fontSize={current === i ? 80 : 64}>{conventional && !i ? 12 : i}</text>
      </g>;
    })}
    {position > start && <path fill="none" stroke={COPPER} strokeWidth="7" strokeLinecap="round"
      d={trace(u => at(start + u * (position - start), 216), 96)} />}
    <line x1="0" y1="0" x2={tip[0]} y2={tip[1]} stroke={COPPER} strokeWidth="7" strokeLinecap="round" />
    <circle r="16" stroke={INK} fill="#0b1e27" strokeWidth="4" />
  </svg>;
}
