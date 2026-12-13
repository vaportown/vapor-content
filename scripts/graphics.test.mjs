import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { Script } from "node:vm";
import { studyFps, studyFrame, studyLength, studyShots } from "../src/engine/studies/catalog.ts";
import { galleryPage } from "./graphic-gallery.mjs";
import { checkGraphicStream } from "./check-graphic.mjs";
import { graphicOptions, library, searchGraphics } from "./graphics.mjs";

const local = library.filter(s => s.kind === "vapor");
const byId = new Map(library.map(s => [s.id, s]));

test("Vapor studies have unique IDs, component paths, and editorial references", () => {
  assert.equal(byId.size, library.length);
  assert.equal(local.length, studyShots.length);
  for (const shot of local) {
    assert.match(shot.id, /^[a-z][a-z0-9-]*$/);
    assert(existsSync(new URL("../" + shot.file, import.meta.url)));
    assert(shot.snippet.includes('<Study id="' + shot.id + '"'));
    assert.equal(shot.command, "npm run graphics -- --render=" + shot.id);
    assert(shot.references.length > 0);
    for (const id of shot.references) {
      assert(byId.has(id), id);
      assert.notEqual(byId.get(id).kind, "vapor");
    }
  }
});

test("a word search returns the renderable matches and keeps precise reference lookups", () => {
  const ids = (...args) => searchGraphics(library, ...args).map(s => s.id);
  assert.deepEqual(ids("CLOUD").slice(0, 2), ["cloudbank", "night-tide"]);
  assert.deepEqual(ids("sea fan"), ["sea-fan"]);
  assert.deepEqual(ids("brass"), ["armillary", "showcases/examples/example-patinated-brass"]);
  assert.deepEqual(ids("water", "guide"), ["shader-art-coding/water-quality"]);
  assert.equal(ids("cloud-lab")[0], "cloud-lab");
  assert.deepEqual(ids("cloud", "lab"), ["cloud-lab"]);
  assert.deepEqual(ids("no_such_technique"), []);
  assert.deepEqual(ids("", "vapor"), local.map(s => s.id));
});

test("each reel frame maps to the still command copied from the gallery", () => {
  let frame = 0;
  const previews = graphicOptions(["--gallery", "--motion"]).previews;
  assert.equal(previews.size, local.length);
  for (const shot of local) {
    assert.equal(shot.start, frame);
    assert(shot.start <= shot.frame && shot.frame < shot.end);
    assert.equal(shot.frame, studyFrame(shot.id));
    assert.deepEqual([...previews.get(shot.frame)], [shot.id]);
    for (; frame < shot.end; frame++) {
      const offset = frame - shot.start;
      const { previews } = graphicOptions(["--render=" + shot.id, "--at=" + (offset / studyFps).toFixed(3)]);
      assert.deepEqual([...previews.get(frame)], [shot.id + "-frame-" + String(offset).padStart(6, "0")]);
    }
    assert.throws(() => studyFrame(shot.id, shot.seconds), /within/);
  }
  assert.equal(frame, studyLength);
});

test("a render takes a local ID and a time inside the selected shot", () => {
  for (const args of [
    ["--render=cloud-lab"], ["--render=../jelly"], ["--render=volumes/01_backlit_cumulus"],
    ["--render=jelly", "--at=-.3"], ["--render=sea-fan", "--at=5"],
    ["--render=jelly", "--at=NaN"], ["--at=2"], ["--motion"], ["--kind=missing"],
    ["--render=glitter", "--gallery"], ["--render=glitter", "--list"], ["--gallery", "cloud"],
    ["--render=cloudbank", "--alpha"], ["--gallery", "--alpha"], ["--alpha"],
    ["--render=jelly", "--motion", "--at=1"],
  ]) assert.throws(() => graphicOptions(args));
});

test("single clips end on the selected study and keep transparent files separate", () => {
  for (const shot of local) {
    const command = ["--render=" + shot.id, "--motion"];
    const { artwork } = graphicOptions(command);
    assert.equal(artwork.name, shot.id);
    assert.equal(artwork.alpha, false);
    assert.deepEqual(artwork.frameRange, [shot.start, shot.end - 1]);
    if (shot.format === "field") assert.throws(() => graphicOptions([...command, "--alpha"]));
    else {
      const alpha = graphicOptions([...command, "--alpha"]);
      assert.equal(alpha.artwork.name, shot.id + "-alpha");
      assert.equal(alpha.artwork.alpha, true);
      assert.deepEqual([...alpha.previews.get(shot.frame)], [alpha.artwork.name]);
    }
  }
});

test("clip checks catch missing alpha, audio, the wrong scale, or a borrowed frame", () => {
  const prores = { codec_name: "prores", profile: "4444", pix_fmt: "yuva444p12le",
    width: 1920, height: 1080, nb_frames: "105", avg_frame_rate: "30/1" };
  const preview = { ...prores, codec_name: "h264", pix_fmt: "yuv420p", width: 960, height: 540 };
  checkGraphicStream([prores], 105, 1920, true);
  checkGraphicStream([preview], 105, 960, false);
  for (const change of [{ pix_fmt: "yuv444p12le" }, { profile: "HQ" }, { nb_frames: "106" },
    { width: 960 }, { avg_frame_rate: "24/1" }]) {
    assert.throws(() => checkGraphicStream([{ ...prores, ...change }], 105, 1920, true));
  }
  assert.throws(() => checkGraphicStream([preview, { codec_name: "aac" }], 105, 960, false));
});

test("offline gallery embeds all data, escapes </script>, and compiles without a build step", () => {
  const escaped = "</script><script>example";
  const html = galleryPage({library, searchGraphics, assets: { example: escaped }});
  assert(!html.includes(escaped));
  assert(!/@@[A-Z]+@@/.test(html));
  assert.match(html, /default-src 'none'; img-src data:; font-src data:; media-src data:/);
  assert.doesNotMatch(html, /<(?:script|img|video|link)[^>]*\s(?:href|src)="https?:/i);
  const data = JSON.parse(html.match(/id="data">(.*?)<\/script>/s)[1]);
  assert.deepEqual(data.library, library);
  assert.equal(data.assets.example, escaped);
  assert.equal(data.fps, studyFps);
  const index = readFileSync(new URL("../public/fonts/NERD-FONTS.md", import.meta.url), "utf8");
  const files = [...index.matchAll(/licenses\/[a-z0-9-]+\.txt/g)];
  assert(files.length >= 16);
  for (const [file] of files) {
    const text = readFileSync(new URL("../public/fonts/" + file, import.meta.url), "utf8");
    assert(data.licenses.some(notice => notice.includes(text)), file);
  }
  const js = html.split("<script>")[1].split("</script>")[0];
  assert(js.includes(searchGraphics.toString()));
  new Script(js);
  for (const [,id] of js.matchAll(/\$\("([-\w]+)"\)/g)) assert(html.includes('id="' + id + '"'), id);
});
