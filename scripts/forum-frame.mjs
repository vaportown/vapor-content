// A snapshot of one authored episode frame, suitable for a whole Forum post.
import { readFileSync } from "node:fs";
import { captionAtTime, timeAtFrame } from "../src/engine/timing.ts";
import { captionLines, lineAt } from "../src/engine/edit.ts";
import { narrated } from "../src/episodes/catalog.ts";

const episodes = new Set(Object.keys(narrated));

export function readEpisode(episode) {
  if (!episodes.has(episode)) throw new Error("Choose an episode from " + [...episodes].join(", ") + ".");
  const read = (file) => JSON.parse(readFileSync(new URL(`../src/episodes/${episode}/${file}`, import.meta.url), "utf8"));
  const { title } = read("script.json");
  return { title, narration: read("narration.generated.json") };
}

// Reject unsupported authored text before emitting a post that clients could
// only display as raw source. Keep the original caption and callout wording.
function card(title, rows) {
  const admits = (s, max) => typeof s === "string" && s.trim() && Buffer.byteLength(s) <= max
    && !/[\p{Cc}\u061c\u200e\u200f\u2028-\u202e\u2066-\u206f]/u.test(s);
  if (!admits(title, 96) || rows.length < 1 || rows.length > 8 || rows.some(([k, v]) => !admits(k, 64) || !admits(v, 256))) {
    throw new Error("This frame exceeds the Forum card's display limits.");
  }
  return { kind: "key_value_card", title, rows };
}

export function forumFrame(episode, frame, { title, narration }, explorer) {
  const time = timeAtFrame(frame, narration);
  const station = narration.stations.find(s => s.startSec <= time && time < s.endSec);
  const caption = narration.phrases[0]?.id
    ? lineAt(captionLines(narration.phrases), time)?.words.map(w => w.text).join(" ")
    : captionAtTime(narration.phrases, time)?.text;
  const ms = Math.round(time * 1000);
  const position = `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
  const details = card(title, [
    ["Episode", episode], ["Position", position], ["Frame", `${frame} at ${narration.fps} fps`],
    ["Station", station?.id ?? "Between stations"], ["Caption cue", caption ?? "Between captions"],
  ]);
  let panel = details;
  if (explorer?.mounted) {
    const trace = card("Illustrated state-space explorer", [
      ["States explored", String(explorer.checkedStates)], ["Invariant", explorer.status],
      ...explorer.callouts.map(({ id, text }) => [id, text]),
    ]);
    panel = { kind: "stack", axis: "vertical", children: [details, trace] };
  }
  const post = "```vapor-view-v1\n" + JSON.stringify(panel) + "\n```";
  if (Buffer.byteLength(post) > 8192) throw new Error("This frame exceeds the Forum post size limit.");
  return post;
}
