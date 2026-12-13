import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { forumFrame, readEpisode } from "./forum-frame.mjs";
import { explorerAtFrame, forumAtFrame } from "./scene-frame.mjs";
import { captionAtTime } from "../src/engine/timing.ts";
import { narrated } from "../src/episodes/catalog.ts";

test("a seek selects the recorded explorer frame without replaying earlier frames", () => {
  const violation = explorerAtFrame(4037);
  assert.equal(violation.checkedStates, 17);
  assert.equal(violation.status, "NoDoubleLease violated · trace found");
  assert.deepEqual(violation.callouts.map(c => [c.id, c.text]), [
    ["root", "leases = {}"], ["a_chk", "Acquire(s1, tok=1)"],
    ["ab_chk", "stale host retry"], ["bug", "DOUBLE LEASE  ✗"],
  ]);
  assert.equal(explorerAtFrame(4036).status, "checking NoDoubleLease");
  assert.equal(explorerAtFrame(4033).callouts.length, 3);
  assert.equal(explorerAtFrame(4031).checkedStates, 16);
  assert.equal(explorerAtFrame(0).mounted, false);
  assert.deepEqual(explorerAtFrame(4037), violation);
});

test("outside the mounted station there are no callouts or counts", () => {
  for (const frame of [3675, 4314]) {
    assert.deepEqual(explorerAtFrame(frame), { episode: "tla101", scene: "explorer3d", frame, fps: 30, mounted: false });
  }
  for (const frame of [-1, 0.1, NaN, Infinity, 5892]) assert.throws(() => explorerAtFrame(frame), RangeError);
});

test("Forum cards seek independently across episodes and retain the illustrated trace", () => {
  const read = (frame, episode) => {
    const post = forumAtFrame(frame, episode);
    assert.match(post, /^```vapor-view-v1\n[^\n]+\n```$/);
    assert.ok(Buffer.byteLength(post) <= 8192);
    return JSON.parse(post.split("\n")[1]);
  };
  const [frame, trace] = read(4037).children;
  assert.equal(Object.fromEntries(frame.rows).Position, "2:14.567");
  assert.equal(Object.fromEntries(frame.rows)["Caption cue"],
    "Drop a single fencing guard, and TLC instantly catches the exact collision that breaks NoDoubleLease.");
  const result = Object.fromEntries(trace.rows);
  assert.equal(result["States explored"], "17");
  assert.equal(result.bug, "DOUBLE LEASE  ✗");
  assert.equal(Object.fromEntries(read(4036).children[1].rows).Invariant, "checking NoDoubleLease");
  assert.equal(Object.fromEntries(read(0).rows)["Caption cue"], "Between captions");
  for (const episode of Object.keys(narrated)) {
    const { narration } = readEpisode(episode);
    for (const station of narration.stations) {
      const frame = Math.ceil(station.startSec * narration.fps);
      const panel = read(frame, episode);
      assert.equal(Object.fromEntries((panel.children?.[0] ?? panel).rows).Station, station.id);
    }
    assert.ok(read(narration.totalFrames - 1, episode));
    assert.throws(() => read(narration.totalFrames, episode), RangeError);
  }
  assert.throws(() => read(0, "../unpublished"), /Choose/);
  assert.deepEqual(read(4037).children[1], trace);
});

test("captions use the same lead, tail and overlap rule as the visible ribbon", () => {
  const first = { startSec: 1, endSec: 2, words: [{ text: "one" }] };
  const next = { startSec: 2.1, endSec: 2.5, words: [{ text: "two" }] };
  assert.equal(captionAtTime([first, next], 0.85), null);
  assert.equal(captionAtTime([first, next], 0.86), first);
  assert.equal(captionAtTime([first, next], 1.99), first);
  assert.equal(captionAtTime([first, next], 2.03), next);
  assert.equal(captionAtTime([first, next], 2.81), next);
  assert.equal(captionAtTime([first, next], 2.83), null);
  assert.equal(captionAtTime([{ ...first, words: [] }], 1.5), null);
});


test("the CLI emits one literal Forum post and fails cleanly on unavailable inputs", () => {
  const entry = fileURLToPath(new URL("./scene-frame.mjs", import.meta.url));
  const run = (...args) => spawnSync(process.execPath, [entry, ...args], { encoding: "utf8" });
  const report = run("100", "--forum", "--episode=ocean-sim");
  assert.equal(report.status, 0);
  assert.equal(report.stdout, forumAtFrame(100, "ocean-sim") + "\n");
  for (const args of [["-1", "--forum"], ["999999", "--forum"], ["1", "--forum", "--episode=unknown"],
                      ["1", "--json", "--episode=synth-101"]]) {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
  }

  const source = readEpisode("synth-101");
  assert.throws(() => forumFrame("synth-101", 0, { ...source, title: "A".repeat(97) }), /display limits/);
  assert.throws(() => forumFrame("synth-101", 0, { ...source, title: "invisible\u2066title" }), /display limits/);
});
