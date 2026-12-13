import React from "react";
import { COPPER, ICE, INK } from "./SplitEditorialScene";

const { sin, cos, PI } = Math;

// Project a sheaf of curved leaves around one binding. The string lengths
// drive the ink marks. Only the selected label is typeset at reading size.
export const Folio: React.FC<{
  files: readonly string[];
  time: number;
  selected: number;
  open?: number;
}> = ({ files, time, selected, open = 1 }) => {
  const turn = 0.34 + 0.12 * sin(time * 0.36);
  const first = files.map((file, index) => {
    const k = index / Math.max(1, files.length - 1);
    const theta = (0.92 - k * 0.84) * PI;
    const lift = (index === selected ? 0.16 : 0) + .023 * sin(9 * k + time * .88);
    const point = (u: number, v: number) => {
      const a = PI / 2 + (theta - PI / 2) * (.70 + .3 * open);
      const l = 452 * (1 + lift);
      const x = (k - 0.5) * 104 + u * l * cos(a) - cos(a) * sin(PI * u) * 52;
      const y = u * l * sin(a) + sin(u * PI) * (62 + 12 * sin(PI * v + k * 6 + time));
      const z = (v - .5) * 540;
      const d = 1600 / (1600 + x * sin(turn) + z * cos(turn) + y * .2);
      return [580 + d * (x * cos(turn) - z * sin(turn)),
        700 - d * (.88 * y + .42 * (z * cos(turn) + x * sin(turn)))];
    };
    const p = (u: number, v: number) => point(u, v).map(x => x.toFixed(2)).join(" ");
    const edge = (v: number, reverse = false) => Array.from({ length: 17 },
      (_, i) => "L" + p(reverse ? 1 - i / 16 : i / 16, v)).join("");
    const paper = "M" + p(0, 0) + edge(0) + edge(1, true) + "Z";
    const focus = index === selected;
    let type = "";
    if (index % 3 === 0 || focus || index === 0 || index === files.length - 1) {
      for (let j = 1; j < 33; j++) {
        const u = .95 - .023 * j;
        const width = .29 + ((file.charCodeAt(j % file.length) + j * 7) % 47) * .013;
        type += "M" + p(u, .09) + "L" + p(u, width);
      }
    }
    return (
      <g key={file} strokeLinejoin="round">
        <path d={paper} fill={focus ? "url(#foil)" : "url(#leaf)"} stroke={focus ? INK : "#5c9d9d"} strokeWidth={1.2} />
        <path d={type} stroke={focus ? "#985c2a" : ICE} opacity={.41} strokeWidth={1.6} strokeDasharray="10 3 8 3 24 4" />
        <path d={"M" + p(0, 0) + edge(0) + "L" + p(1, 1)} fill="none"
          stroke={focus ? COPPER : index % 4 === 1 ? INK : ICE} strokeWidth={focus ? 5 : 1.8} opacity={focus ? 1 : .82} />
      </g>
    );
  });
  return <svg width="1160" height="990" viewBox="0 0 1160 990" style={{ overflow: "visible" }}>
    <defs>
      <linearGradient id="leaf" x1="0" y1="0" x2=".15" y2="1">
        <stop stopColor="#599b9f" />
        <stop offset=".43" stopColor="#174454" />
        <stop offset=".87" stopColor="#071925" />
        <stop offset="1" stopColor="#306c76" />
      </linearGradient>
      <linearGradient id="foil" x1="0" y1="0" x2=".4" y2=".8">
        <stop stopColor="#fff8d8" /><stop offset=".6" stopColor={COPPER} /><stop offset="1" stopColor="#773721" />
      </linearGradient>
    </defs>
    {first.slice(0, Math.ceil(files.length / 2)).reverse()}
    {first.slice(Math.ceil(files.length / 2))}
  </svg>;
};
