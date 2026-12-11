// Export the recorded explorer as an offline page or a Vapor workspace plugin.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import narration from "../src/episodes/tla101/narration.generated.json" with {type:"json"};
import {explorerAtFrame} from "./scene-frame.mjs";

export function recordedExplorer() {
  const stops = [];
  let first;
  let last;
  let previous;
  for (let frame = 0; frame < narration.totalFrames; frame++) {
    const scene = explorerAtFrame(frame);
    if (!scene.mounted) continue;
    if (last !== undefined && frame !== last + 1) {
      throw new Error("The recorded explorer spans separate intervals.");
    }
    first ??= frame;
    last = frame;
    const state = {checkedStates: scene.checkedStates, status: scene.status, callouts: scene.callouts};
    const signature = JSON.stringify(state);
    if (previous === signature) continue;
    previous = signature;
    stops.push({frame, ...state});
  }
  if (!stops.length) throw new Error("The recorded episode contains no explorer frames.");
  return {first, last, fps: narration.fps, stops};
}

export function explorerHTML(recording) {
  // The episode owns the text. Preserve it as data even when it contains HTML delimiters.
  const json = JSON.stringify(recording).replaceAll("<", "\\u003c");
  const template = readFileSync(new URL("./explorer-panel.html", import.meta.url), "utf8");
  return template.replace("<!-- recorded frames -->", () =>
    '<script type="application/json" id="recording">' + json + "</script>");
}

export function explorerPlugin(recording) {
  const html = explorerHTML(recording);
  if (Buffer.byteLength(html) > 32 * 1024) throw new RangeError("The explorer exceeds the authorized web surface size.");
  const final = recording.stops.at(-1);
  const node = {kind:"stack",axis:"vertical",children:[
    {kind:"isolated_web_surface", title:"Recorded state-space explorer", html, height_pt:410},
    {kind:"key_value_card", title:"Recorded outcome", rows:[
      ["States explored", String(final.checkedStates)], ["Invariant",final.status],
      ["Composition frames", recording.first + "–" + recording.last + " at " + recording.fps + " fps"]]},
  ]};
  return 'export default definePlugin({id:"vapor-content/explorer",pages:{explorer:{title:"State-space explorer",render(){return ' +
    JSON.stringify(node) + ';}}}});\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const format = process.argv[2];
  if (process.argv.length !== 3 || !["--html","--plugin"].includes(format)) {
    console.error("Usage: node scripts/explorer-panel.mjs --html | --plugin");
    process.exitCode = 1;
  } else {
    const recording = recordedExplorer();
    if (format === "--plugin") process.stdout.write(explorerPlugin(recording));
    else process.stdout.write('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>Recorded state-space explorer</title></head><body>' +
      explorerHTML(recording) + "</body></html>\n");
  }
}
