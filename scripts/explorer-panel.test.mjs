import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import {recordedExplorer, explorerHTML, explorerPlugin} from "./explorer-panel.mjs";
import {explorerAtFrame} from "./scene-frame.mjs";

test("each selectable composition frame replays the actual state and callouts", () => {
  const {first, last, fps, stops} = recordedExplorer();
  assert.ok(stops.length && fps > 0);
  assert.equal(explorerAtFrame(first - 1).mounted, false);
  assert.equal(explorerAtFrame(last + 1).mounted, false);
  let cursor = 0;
  for (let frame = first; frame <= last; frame++) {
    if (stops[cursor + 1]?.frame === frame) cursor++;
    const {checkedStates, status, callouts} = explorerAtFrame(frame);
    assert.deepEqual({...stops[cursor], frame}, {frame, checkedStates, status, callouts});
  }
  assert.equal(cursor + 1, stops.length);
});

test("the plugin includes a portable result and the recorded markup stays bounded", () => {
  const recording = recordedExplorer();
  const prefix = "export default ";
  const generated = explorerPlugin(recording);
  assert.ok(generated.startsWith(prefix));
  const plugin = vm.runInNewContext(generated.slice(prefix.length), {definePlugin: value => value});
  const {children} = plugin.pages.explorer.render();
  assert.equal(plugin.id, "vapor-content/explorer");
  assert.equal(children[0].kind, "isolated_web_surface");
  assert.equal(children[0].html, explorerHTML(recording));
  assert.ok(Buffer.byteLength(children[0].html) <= 32 * 1024);
  assert.equal(children[1].kind, "key_value_card");
  assert.equal(children[1].rows[1][1], recording.stops.at(-1).status);
  assert.equal(children[1].rows[0][1], String(recording.stops.at(-1).checkedStates));
});

test("authored markup-like labels remain text in the recorded data", () => {
  const label = "A < B </script> & a $$ caption";
  const html = explorerHTML({stops:[{status:label}]});
  const data = html.match(/<script type="application\/json" id="recording">([^<]*)<\/script>/);
  assert.ok(data);
  assert.equal(JSON.parse(data[1]).stops[0].status, label);
});
