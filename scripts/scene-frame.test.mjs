import assert from "node:assert/strict";
import test from "node:test";
import { explorerAtFrame } from "./scene-frame.mjs";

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
