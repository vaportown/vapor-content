import React, { useLayoutEffect, useMemo, useRef } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { CAPTION, captionLines, lineAt } from "./edit";
import { ensureOpenMonoNerdLoaded } from "./fonts";
import type { TimedPhrase } from "./TemporalCaptions";
import { VAPOR_FONT_FAMILY } from "./tokens";

const width = 1920;
const height = 192;

export const TerminalCaptions: React.FC<{
  readonly phrases: readonly TimedPhrase[];
  readonly timeSec: number;
  readonly accentColor?: string;
  readonly paper?: boolean;
}> = ({ phrases, timeSec, paper = false, accentColor = paper ? "#963516" : "#ffc78b" }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lines = useMemo(() => captionLines(phrases), [phrases]);
  const line = lineAt(lines, timeSec);
  const next = line?.words.findIndex(w => timeSec < w.startSec - .035) ?? -1;
  const current = (next < 0 ? line?.words.length ?? 0 : next) - 1;
  const text = line?.words.map(word => word.text).join(" ");

  // Keep the words and the wash in one texture. With separate DOM tiles
  // the compositor could screenshot a new word before painting its wash.
  useLayoutEffect(() => {
    if (!line || !text) return;
    const handle = delayRender("Typesetting the caption");
    let ready = false;
    const release = () => {
      if (!ready) continueRender(handle);
      ready = true;
    };
    ensureOpenMonoNerdLoaded().then(() => {
      if (ready) return;
      const pen = canvas.current!.getContext("2d")!;
      pen.clearRect(0, 0, width, height);
      pen.save();
      const wash = pen.createLinearGradient(0, 0, 0, height * .7);
      wash.addColorStop(0, paper ? "rgba(246,240,223,0)" : "rgba(4,10,16,0)");
      wash.addColorStop(1, paper ? "#f6f0df" : "rgba(4,10,16,.94)");
      pen.fillStyle = wash;
      pen.fillRect(0, 0, width, height);
      pen.font = CAPTION.fontSize + "px " + VAPOR_FONT_FAMILY;
      if (!paper) {
        pen.shadowColor = "#03070b";
        pen.shadowBlur = 8;
        pen.shadowOffsetY = 2;
      }
      const metrics = pen.measureText(text);
      const baseline = CAPTION.top - (1080 - height) +
        (CAPTION.height + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
      let x = (width - metrics.width) * .5;
      for (const [i, word] of line.words.entries()) {
        pen.fillStyle = i === current ? accentColor : paper ? "#17292c" : "#f5f1e9";
        pen.fillText(word.text, x, Math.round(baseline));
        x += pen.measureText(word.text + " ").width;
      }
      pen.restore();
      release();
    }).catch(error => { if (!ready) cancelRender(error); });
    return release;
  }, [line, text, current, paper, accentColor]);

  return line ? <canvas ref={canvas} width={width} height={height} aria-label={text}
    style={{ position: "absolute", inset: "auto 0 0", pointerEvents: "none" }}/> : null;
};
