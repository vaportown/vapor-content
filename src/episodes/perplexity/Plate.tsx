import React from "react";
import { At } from "../../engine/Scene";
import { INK, Label, QUIET } from "../../engine/SplitEditorialScene";
import { SourceCamera, type Mark } from "../../engine/SourceCamera";
import { type Crop } from "../../engine/crop";
import { figures, type Figure } from "./figures";

export function Plate({ id, box, crop, marks }: {
  id: Figure; box: readonly [number,number,number,number]; crop: Crop; marks?: Mark[];
}) {
  const [x,y,width,height] = box;
  return <SourceCamera src={"media/perplexity/" + id + ".png"} sheet={figures[id]}
    x={x} y={y} width={width} height={height} crop={crop} marks={marks}
    ground={id === "epoch" || id === "openai" ? "white" : "#faf9f5"}/>;
}

export function RunningHead({ left, right, color = INK }: {left:string; right:string; color?:string}) {
  return <>
    <At x={104} y={74} align="left"><Label size={30} color={color}>{left}</Label></At>
    <At x={1816} y={74} align="right"><Label size={28} color={color === INK ? QUIET : color}>{right}</Label></At>
  </>;
}
