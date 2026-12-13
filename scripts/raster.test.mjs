import assert from "node:assert/strict";
import { test } from "node:test";
import { inspectFrame, missingPrint, repeatedRaster } from "./film-picture.mjs";
import { readFilm } from "./film.mjs";
import { studyPrint } from "./film-print.mjs";
import { studyFps, studyShots } from "../src/engine/studies/catalog.ts";
import { reviewBatch, captureStills } from "./film-capture.mjs";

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

test("a number missing on consecutive frames fails even when both neighbours match", async () => {
  const { cut, print } = readFilm("perplexity", { audio: false });
  const film = { cut, print, lines: [] };
  const shot = print[194];
  assert.deepEqual(shot.map(s => s.name), ["date", "publisher", "model", "measure", "number"]);
  // There is deliberately no ink halfway through the handoff.
  assert.equal(print[160].length, 0);
  assert.equal(print[418], undefined);
  const blank = new Uint8Array(320 * 180);
  const good = blank.slice();
  for (const { x, y, w, h } of shot) {
    for (let row = y/6; row < (y+h)/6; row++) good.fill(205, 320*row+x/6, 320*row+(x+w)/6);
  }
  const lost = good.slice();
  for (let y=70; y<97; y++) lost.fill(0,320*y+197,320*y+252);
  const { flash, missing } = inspectFrame(film, 194, lost, lost, lost);
  assert.equal(flash, false);
  assert.equal(missing, "number");
  assert.equal(missingPrint(good, shot), undefined);
  assert.equal(missingPrint(lost, print[160]), undefined);
  assert.throws(() => missingPrint(good, [{ ...shot[0], w: 0 }]), /Invalid print area/);
  const batch = { start: 194, end: 196 };
  const images = new Map([[193,good],[194,lost],[195,lost],[196,good]]);
  const read = () => i => images.get(i);
  await assert.rejects(reviewBatch(film, batch, read, async () => {}), /194 \(number\), 195 \(number\)/);
  await reviewBatch(film, batch, read, async retry => {
    assert.deepEqual(retry,[194,195]);
    for (const i of retry) images.set(i,good);
  });
  const inspect = (frame, checks) => missingPrint(frame,checks);
  const saved = [];
  await captureStills([160,194], (frames, receive, retry) => {
    for (const i of frames) receive(retry ? good : lost,i);
  }, (frame,i) => saved.push([i,frame === good]), { inspect, print });
  assert.deepEqual(saved, [[160,false],[194,true]]);
});
