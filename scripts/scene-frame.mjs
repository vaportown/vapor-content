// Read one composition frame without mounting React, creating a GPU or playing audio.
import { pathToFileURL } from "node:url";
import { stateSpaceFrame } from "../src/engine/stateSpaceFrame.ts";
import { explorerClock, explorerLabels } from "../src/episodes/tla101/explorerClock.ts";
import narration from "../src/episodes/tla101/narration.generated.json" with { type: "json" };

export function explorerAtFrame(frame) {
  if (!Number.isSafeInteger(frame) || frame < 0 || frame >= narration.totalFrames) {
    throw new RangeError(`Frame must be an integer between 0 and ${narration.totalFrames - 1}.`);
  }
  const time = explorerClock(narration, frame / narration.fps);
  const source = { episode: "tla101", scene: "explorer3d", frame, fps: narration.fps };
  if (!time.mounted) return { ...source, mounted: false };
  const scene = stateSpaceFrame(time.localSec, time.exploreStartSec, time.collisionSec, explorerLabels);
  return { ...source, mounted: true, checkedStates: scene.checkedStates, status: scene.status,
    callouts: scene.callouts.map(({node, text}) => ({id: node.id, text})) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [value, format] = process.argv.slice(2);
  try {
    if (process.argv.length > 4 || !/^\d+$/.test(value ?? "") || (format && format !== "--json")) {
      throw new Error("Usage: node scripts/scene-frame.mjs FRAME [--json]");
    }
    const scene = explorerAtFrame(Number(value));
    if (format === "--json") console.log(JSON.stringify(scene, null, 2));
    else if (!scene.mounted) console.log(`Frame ${scene.frame}: explorer diagram outside its station.`);
    else console.log([`Frame ${scene.frame} · ${scene.checkedStates} states explored · ${scene.status}`,
      ...scene.callouts.map(({text}) => `  ${text}`)].join("\n"));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
