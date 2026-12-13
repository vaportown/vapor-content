import React, { useLayoutEffect, useRef } from "react";

// A moving reconstruction of a glint field viewed from above. A fixed set
// of facets changes its tilt over time. Bright points appear near alignment.
export function Glints({ time }: { time: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const t = time;
    ctx.resetTransform();
    ctx.clearRect(0, 0, 1100, 1080);
    ctx.translate(526, 500);
    ctx.rotate(.31);
    ctx.globalCompositeOperation = "lighter";
    let seed = 1951;
    const r = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 22400; i++) {
      const a = r() * 2 * Math.PI;
      const d = Math.sqrt(r());
      const x = d * 384 * Math.cos(a);
      const y = d * 485 * Math.sin(a);
      const light = Math.sin(5 * r() + .038 * x + .066 * y + t * 2.22 + 1.3 * Math.sin(t + y * .02));
      const glint = Math.exp(-6.1 * d * d) * Math.pow((light + 1) / 2, 8);
      ctx.fillStyle = glint > .15 ? "#ffd58c" : "#47b0d4";
      ctx.globalAlpha = Math.min(1, (.18 + .13 * light + glint * 1.25) * (1 - d ** 6));
      ctx.beginPath();
      ctx.ellipse(x, y, 1.2 + 2.1 * r() + glint * 16, .65 + 3 * glint, -.05 + .2 * light, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [time]);
  return <canvas ref={ref} width={1100} height={1080}/>;
}
