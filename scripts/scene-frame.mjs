// Read one composition frame without mounting React, creating a GPU or playing audio.
import { forumFrame, readEpisode } from "./forum-frame.mjs";
import { pathToFileURL } from "node:url";
import { timeAtFrame } from "../src/engine/timing.ts";
import { stateSpaceFrame } from "../src/engine/stateSpaceFrame.ts";
import { explorerClock, explorerLabels } from "../src/episodes/tla101/explorerClock.ts";
import narration from "../src/episodes/tla101/narration.generated.json" with { type: "json" };

export function explorerAtFrame(frame) {
  const time = explorerClock(narration, timeAtFrame(frame, narration));
  const source = { episode: "tla101", scene: "explorer3d", frame, fps: narration.fps };
  if (!time.mounted) return { ...source, mounted: false };
  const scene = stateSpaceFrame(time.localSec, time.exploreStartSec, time.collisionSec, explorerLabels);
  return { ...source, mounted: true, checkedStates: scene.checkedStates, status: scene.status,
    callouts: scene.callouts.map(({node, text}) => ({id: node.id, text})) };
}

export function forumAtFrame(frame, episode = "tla101") {
  const source = readEpisode(episode);
  return forumFrame(episode, frame, source, episode === "tla101" ? explorerAtFrame(frame) : undefined);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [value, format, choice, ...extra] = process.argv.slice(2);
  try {
    if (!/^\d+$/.test(value ?? "") || (format !== undefined && !["--json", "--forum"].includes(format))
        || (choice !== undefined && (format !== "--forum" || !choice.startsWith("--episode="))) || extra.length) {
      throw new Error("Usage: node scripts/scene-frame.mjs FRAME [--json | --forum [--episode=ID]]");
    }
    const frame = Number(value);
    if (format === "--forum") {
      const episode = choice === undefined ? "tla101" : choice.slice("--episode=".length);
      console.log(forumAtFrame(frame, episode));
    } else {
      const scene = explorerAtFrame(frame);
      if (format === "--json") console.log(JSON.stringify(scene, null, 2));
      else if (!scene.mounted) console.log(`Frame ${scene.frame}: explorer diagram outside its station.`);
      else console.log([`Frame ${scene.frame} · ${scene.checkedStates} states explored · ${scene.status}`,
        ...scene.callouts.map(({text}) => `  ${text}`)].join("\n"));
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
