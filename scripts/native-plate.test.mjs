import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { studyShots } from "../src/engine/studies/catalog.ts";
import { ringSize } from "../src/engine/studies/rings.ts";
import { preparePlate, renderNative } from "./native-plate.mjs";

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), "plate-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, "plates");
}

test("reject unknown plates, invalid frames, and unsafe destinations before compilation", async t => {
  const directory = scratch(t);
  const prepare = (frames, id = "armillary") => preparePlate({ directory, id, frames });
  const first = { frame: 100, time: 0 };
  await prepare([]);
  await assert.rejects(prepare([first], "../armillary"), /Unknown native plate/);
  await assert.rejects(prepare(new Array(2)), /ascending frame/);
  for (const frame of [-1, .1, "2", NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    await assert.rejects(prepare([{ ...first, frame }]), /ascending frame/);
  }
  for (const time of [-1, "2", NaN, Infinity, 86400]) {
    await assert.rejects(prepare([{ ...first, time }]), /local times/);
  }
  await assert.rejects(prepare([first, first]), /ascending frame/);
  await assert.rejects(prepare([first, { ...first, frame: 5 }]), /ascending frame/);
  assert(!existsSync(directory));
  mkdirSync(directory);
  writeFileSync(join(directory, "100.png"), "previous");
  await assert.rejects(prepare([first]), /empty directory/);
  assert.equal(readFileSync(join(directory, "100.png"), "utf8"), "previous");
});

test("standalone renders stay within the shot and use the matching poster", async () => {
  const shot = studyShots.find(s => s.id === "armillary");
  const name = "armillary-cpp";
  const art = { name, alpha: false, macro: false, shot, frameRange: [shot.start, shot.end - 1] };
  const render = (frame, label, change = {}, motion = false) => renderNative({
    artwork: { ...art, ...change }, previews: new Map([[frame, new Set([label])]]), motion,
  });
  for (const change of [{ name: "../out" }, { macro: true }, { alpha: true }, { frameRange: [0, 1] }]) {
    await assert.rejects(render(shot.frame, name, change), /registered armillary/);
  }
  await assert.rejects(render(shot.end, name), /preview/);
  await assert.rejects(render(shot.frame, "../file"), /preview/);
  await assert.rejects(render(shot.start, name + "-frame-000001"), /preview/);
  await assert.rejects(render(shot.start, name + "-frame-000000", {}, true), /poster/);
});

const tools = spawnSync("ffmpeg", ["-version"]).status === 0 && spawnSync("c++", ["--version"]).status === 0;
test("sparse frame names preserve the same RGBA pose on a backwards seek",
  { skip: tools ? false : "Requires FFmpeg and C++17" }, async t => {
    const directory = scratch(t);
    const frames = [{ frame: 6187, time: 4.9 }, { frame: 6299, time: 0 }, { frame: 6343, time: 4.9 }];
    const pending = preparePlate({ id: "armillary", directory, frames });
    frames.at(-1).frame = 9000;
    await pending;
    assert.deepEqual(readdirSync(directory).sort(), ["6187.png", "6299.png", "6343.png"]);
    const png = readFileSync(join(directory, "6343.png"));
    assert(png.equals(readFileSync(join(directory, "6187.png"))));
    assert(!png.equals(readFileSync(join(directory, "6299.png"))));
    // PNG IHDR records the dimensions, bit depth, and colour type (6 = RGBA).
    assert.equal(png.readUInt32BE(16), ringSize);
    assert.equal(png.readUInt32BE(20), ringSize);
    assert.equal(png[24], 8);
    assert.equal(png[25], 6);
    const alpha = execFileSync("ffmpeg", ["-v", "error", "-i", join(directory, "6343.png"),
      "-vf", "alphaextract", "-f", "rawvideo", "-"]);
    assert(alpha.includes(0) && alpha.includes(255) && alpha.some(v => v > 0 && v < 255));
  });
