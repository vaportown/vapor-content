import { editClock, type Cut } from "../../engine/edit.ts";

// Keep the source visible from frame zero. If the score or date vanishes
// next to the image during a browser capture, reprint the affected frame.
export function opening(cut: Cut) {
  const { beat } = editClock(cut);
  return {
    focus: beat("spots") - 1.22, second: beat("spots","Astra") - .19,
    calendar: beat("headstart") - .18, turn: beat("footnote") - .12,
    out: beat("race") - .19,
  };
}

export function readingChecks(cut: Cut) {
  const { focus, second, calendar, turn } = opening(cut);
  const { beat, station } = editClock(cut);
  // Check both halves throughout the hold, even when a dropped label
  // lasts several frames and the images either side look identical.
  const pair = (unit:string, x:number, dx:number, y:number, w:number, h:number) =>
    ["Anthropic", "OpenAI"].map((lab,i) => ({
      name:lab+" "+unit, x:x+i*dx, y, w, h, coverage:.051, luma:84,
    }));
  const checks = Array.from({ length: cut.totalFrames }, (_, frame) => {
    const t = frame / cut.fps;
    if (t >= turn) {
      const scene = station(t).id;
      if (scene === "pace" || (scene === "race" && t > beat("year")-.14)) {
        const index = scene === "race";
        const year = index ? beat("year") : 0;
        return [
          ...pair("name",360,918,126,270,84),
          ...(t > (index ? year+1.18 : beat("small")+1.4) ?
            pair("first year",252,918,666,180,78) : []),
          ...(t > (index ? year+2.86 : beat("big")+1.46) ?
            pair("second year",564,918,666,180,78) : []),
          ...(t > beat(index ? "factor":"double")+.18 && (index || t < beat("stair")) ?
            pair(index ? "AECI":"loss",300,918,816,402,78) : []),
        ];
      }
      if (scene === "tasks" && t >= beat("rates")-.34) {
        const games = t >= beat("reverse")+.22;
        const start = games ? beat("reverse")+.22 : beat("rates")-.36;
        return [
          ...pair("model",552,894,420,210,48),
          ...(t > start+1.95 ? pair(games ? "win":"program",552,894,516,234,138) : []),
        ];
      }
      if (scene === "clock" && t < beat("bug")-.2) return pair("clock",432,828,528,228,120);
      return undefined;
    }
    if (t < calendar) return [
      { name:"figure", x:786, y:138, w:984, h:654, coverage:.71, luma:160 },
      { name:"source", x:108, y:138, w:510, h:60, coverage:.04, luma:79 },
      ...(t > focus + .6 ? [
        { name:"model", x:108, y:300, w:216, h:48, coverage:.09, luma:79 },
        { name:"September", x:108, y:372, w:456, h:108, coverage:.06, luma:79 },
      ] : []),
      ...(t > second + .5 ?
        [{ name:"Astra", x:108, y:552, w:306, h:48, coverage:.09, luma:79 },
          { name:"November", x:108, y:624, w:456, h:108, coverage:.06, luma:79 }] : []),
    ];
    return [
      { name:"release dates", x:816, y:252, w:888, h:216, coverage:.62, luma:160 },
      ...(t >= beat("public")+.21 ?
        [{ name:"interval", x:102, y:384, w:558, h:198, coverage:.08, luma:78 }] : []),
    ];
  });
  return checks;
}
