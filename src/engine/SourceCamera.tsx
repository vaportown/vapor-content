import React from "react";
import { Img, staticFile } from "remotion";
import { projection, type Crop, type Position } from "./crop";

// Draw editorial marks on a separate layer. The original image stays intact.
export type Mark = { at: Position; color: string; amount: number; radius?: number };
export function SourceCamera({ src, sheet, crop, x, y, width, height, marks = [], ground = "#faf9f5" }: {
  src: string; sheet: {width: number; height: number}; crop: Crop;
  x: number; y: number; width: number; height: number; marks?: Mark[]; ground?: string;
}) {
  const { scale, left, top, map } = projection(width, crop);
  return <div style={{ position:"absolute", left:x, top:y, width, height, overflow:"hidden", background:ground }}>
    <Img src={staticFile(src)} style={{position:"absolute", left, top,
      width:sheet.width*scale, height:sheet.height*scale}}/>
    <svg width={width} height={height} style={{position:"absolute", inset:0}}>
      {marks.map(({at,color,amount,radius = 41},i) => {
        if (amount <= 0) return null;
        const [cx,cy] = map(at);
        // A pencil stroke, with a small overlap at the end of the loop.
        return <g key={i} transform={`translate(${cx} ${cy}) rotate(${-17 + 9*i})`}>
          <path d={`M-${radius} 0 C-${radius} -${1.27*radius} ${radius} -${1.39*radius} ${radius} 0
            S-${1.25*radius} ${1.33*radius} -${radius*.91} -${.38*radius}`}
            pathLength="1" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round"
            strokeDasharray={Math.min(1,amount) + " 1"}/>
        </g>;
      })}
    </svg>
  </div>;
}
