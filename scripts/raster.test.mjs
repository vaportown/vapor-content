import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { inspectFrame, invalidPng, missingPrint, repeatedRaster } from "./film-picture.mjs";
import { readFilm } from "./film.mjs";
import { studyPrint } from "./film-print.mjs";
import { studyFps, studyShots } from "../src/engine/studies/catalog.ts";
import { reviewBatch, captureStills, letteringReport } from "./film-capture.mjs";
import { layoutPrefix, typeWarnings } from "../src/engine/lettering.ts";

test("check individual text runs, allowing small bearings and stacked lines", () => {
  const stage = { left: 0, top: 0, right: 1920, bottom: 1080 };
  const label = { label: "Side = 24", left: 120, top: 695, right: 345, bottom: 748, group: {} };
  const newLine = { label: "Only finitely many.", left: 120, top: 693, right: 753, bottom: 772, group: {} };
  assert.deepEqual(typeWarnings(stage,[label,newLine]), ["Overlap · Side = 24 / Only finitely many."]);
  assert.deepEqual(typeWarnings(stage,[label,{ ...newLine, group: label.group }]), []);
  assert.deepEqual(typeWarnings(stage,[label,{ ...newLine, left: 341 }]), []);
  assert.deepEqual(typeWarnings(stage,[label,{ ...newLine, top: 741 }]), []);
  assert.deepEqual(typeWarnings(stage,[{ ...label, left: -10 }]), ["Off frame · Side = 24"]);
});

test("a warning from several capture tabs reports each frame once, in order", () => {
  const log = letteringReport();
  log.receive({ text: "Loading fonts" });
  for (const frame of [2591, 2589, 2590, 2591, 2593]) {
    log.receive({ text: layoutPrefix + JSON.stringify({ frame, issues: ["Side"] }) });
  }
  assert.deepEqual(log.lines(), ["2589-2591, 2593 · Side"]);
});

// A compositor repeated the first 756 by 356 pixels of an ocean shot.
// Synthetic waves avoid a binary fixture. Use different periods too.
function image(w, h, noise = 0) {
  return Uint8Array.from({ length: 320 * 180 }, (_, i) => {
    const x = (i % 320) % w, y = Math.floor(i / 320) % h;
    return 40 + x*.25 + y*.36 + 13*Math.sin(x*.038+y*.054) + noise*(i % 3 - 1);
  });
}

test("detect a repeated viewport in both dimensions and ignore a uniform matte or one-axis pattern", () => {
  for (const [x, y] of [[126,59], [83,48], [160,78]]) {
    assert.equal(repeatedRaster(image(x,y,1)), true);
    assert.equal(repeatedRaster(image(x,180)), false);
    assert.equal(repeatedRaster(image(320,y)), false);
  }
  assert.equal(repeatedRaster(image(320,180)), false);
  assert.equal(repeatedRaster(new Uint8Array(320*180).fill(90)), false);
});

test("decode a large still from a private file and release it on success and failure", () => {
  const bytes = Buffer.alloc(2_400_000, 12);
  const paths = [];
  const check = file => {
    assert.deepEqual(readFileSync(file), bytes);
    paths.push(file);
  };
  assert.equal(invalidPng(bytes, undefined, path => {
    check(path);
    return image(320,180);
  }), false);
  assert.throws(() => invalidPng(bytes, undefined, path => {
    check(path);
    throw new Error("Bad PNG");
  }), /Bad PNG/);
  assert.equal(new Set(paths).size, 2);
  for (const path of paths) assert(!existsSync(path));
});

test("a persistent tile in a caption-free shot is an export error", async () => {
  const film = { cut: { fps: 30 }, lines: [] };
  const batch = { start: 0, end: 2 };
  const frames = [image(320,180), image(126,59)];
  const read = () => i => frames[i];
  await assert.rejects(reviewBatch(film, batch, read, async () => {}), /Repeated raster.*1/);
  await reviewBatch(film, batch, read, async retry => {
    assert.deepEqual(retry, [1]);
    frames[1] = frames[0];
  });
});

test("check the closing address apart from the symbol, across the film and reel fades", () => {
  const shot = studyShots.find(s => s.id === "signature");
  const reel = studyPrint();
  const frame = shot.start + Math.round(1.8 * studyFps);
  const incomplete = new Uint8Array(320*180);
  incomplete.fill(240, 66*320, 92*320);
  assert.equal(missingPrint(incomplete, reel[frame]), "vapor.town");
  assert.equal(reel[shot.start], undefined);
  assert.equal(reel[shot.end], undefined);
  const white = new Uint8Array(320*180).fill(255);
  assert.equal(missingPrint(white, reel[frame]), undefined);
  for (const id of ["perplexity", "absolute-shtuka", "sun-path"]) {
    const { cut, print } = readFilm(id, { audio:false });
    const at = cut.totalFrames - Math.round(cut.fps * 1.3);
    assert.equal(missingPrint(incomplete, print[at]), "vapor.town");
    assert.equal(missingPrint(white, print[at]), undefined);
    assert.equal(print[cut.totalFrames - 1], undefined);
  }
});

test("recapture only the bad poster and never publish the broken buffer", async () => {
  const requests = [], saved = [];
  const good = image(320,180), bad = image(126,59);
  const capture = async (frames, save) => {
    requests.push(frames);
    for (const frame of frames) save(requests.length === 1 && frame === 12 ? bad : good, frame);
  };
  await captureStills([12,19], capture, (buffer, frame) => {
    assert.equal(buffer, good);
    saved.push(frame);
  }, { inspect: repeatedRaster });
  assert.deepEqual(requests, [[12,19],[12]]);
  assert.deepEqual(saved, [19,12]);
  await assert.rejects(captureStills([12], (_, save) => save(bad,12),
    () => assert.fail("Bad picture escaped"), { inspect: repeatedRaster }), /Repeated raster.*12/);
});

test("a date missing on consecutive frames fails even when both neighbours match", async () => {
  const { cut, print } = readFilm("perplexity", { audio: false });
  const film = { cut, print, lines: [] };
  const at = Math.round(8*cut.fps);
  const early = Math.round(2*cut.fps);
  const shot = print[at];
  assert.deepEqual(shot.map(s => s.name), ["figure", "source", "model", "September", "Astra", "November"]);
  assert.deepEqual(print[early].map(s => s.name), ["figure","source"]);
  assert.equal(print[18*cut.fps], undefined);
  const blank = new Uint8Array(320 * 180);
  const good = blank.slice();
  for (const { x, y, w, h } of shot) {
    for (let row = y/6; row < (y+h)/6; row++) good.fill(205, 320*row+x/6, 320*row+(x+w)/6);
  }
  const lost = good.slice();
  const { x, y, w, h } = shot.find(s => s.name === "November");
  for (let row=y/6; row<(y+h)/6; row++) lost.fill(0,320*row+x/6,320*row+(x+w)/6);
  const { flash, missing } = inspectFrame(film, at, lost, lost, lost);
  assert.equal(flash, false);
  assert.equal(missing, "November");
  assert.equal(missingPrint(good, shot), undefined);
  assert.equal(missingPrint(lost, print[early]), undefined);
  assert.throws(() => missingPrint(good, [{ ...shot[0], w: 0 }]), /Invalid print area/);
  const batch = { start: at, end: at+2 };
  const images = new Map([[at-1,good],[at,lost],[at+1,lost],[at+2,good]]);
  const read = () => i => images.get(i);
  await assert.rejects(reviewBatch(film, batch, read, async () => {}), err => err.message.includes(`${at} (November), ${at+1} (November)`));
  await reviewBatch(film, batch, read, async retry => {
    assert.deepEqual(retry,[at,at+1]);
    for (const i of retry) images.set(i,good);
  });
  const inspect = (frame, checks) => missingPrint(frame,checks);
  const saved = [];
  await captureStills([early,at], (frames, receive, retry) => {
    for (const i of frames) receive(retry ? good : lost,i);
  }, (frame,i) => saved.push([i,frame === good]), { inspect, print });
  assert.deepEqual(saved, [[early,false],[at,true]]);
});

test("both labs keep their numbers through chart holds, changes of task and units", () => {
  const { cut, print } = readFilm("perplexity", { audio: false });
  for (const [second, metric] of [[75,"loss"],[151,"AECI"],[196,"program"],[204,"win"],[213,"clock"],[221,"clock"]]) {
    const at = Math.round(second*cut.fps);
    const checks = print[at] ?? [];
    for (const lab of ["Anthropic","OpenAI"]) {
      const name = lab + " " + metric;
      const box = checks.find(area => area.name === name);
      assert.ok(box, "Check " + name + " at " + second);
      const image = new Uint8Array(320*180).fill(210);
      for (let y = box.y/6; y < (box.y+box.h)/6; y++) {
        image.fill(4,320*y+box.x/6,320*y+(box.x+box.w)/6);
      }
      assert.equal(missingPrint(image, checks),name);
    }
  }
});
