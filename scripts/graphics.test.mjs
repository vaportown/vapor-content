import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { Script } from "node:vm";
import { studyFps, studyFrame, studyLength, studyShots } from "../src/engine/studies/catalog.ts";
import { galleryPage } from "./graphic-gallery.mjs";
import { checkGraphicStream } from "./check-graphic.mjs";
import { graphicOptions, library, searchGraphics } from "./graphics.mjs";
import { ringFrames, ringStart } from "../src/episodes/absolute-shtuka/plate.ts";
import { primes, ringPose } from "../src/engine/studies/rings.ts";
import { renderOptions } from "./render-episode.mjs";
import { readFilm } from "./film.mjs";
import { chapterMetadata, notes } from "./film-delivery.mjs";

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
  assert.deepEqual(ids("brass"), ["armillary", "showcases/examples/example-patinated-brass", "cpp/1", "cpp/19", "cpp/315"]);
  assert.equal(ids("C++ 613")[0], "cpp/613");
  assert.equal(ids("154a", "cpp")[0], "cpp/613");
  assert.equal(ids("watch", "cpp").includes("cpp/613"), true);
  assert.equal(ids("C++ Twelve Steps")[0], "films/twelve-steps-from-the-sea");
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

test("native rendering is opt-in, with a fixed scene and separate names for every export", () => {
  for (const args of [["--cpp"], ["--render=armillary", "--macro"], ["--gallery", "--macro", "--cpp"],
    ["--render=jelly", "--cpp"], ["--render=cpp/613", "--cpp"], ["--render=../armillary", "--cpp"]]) {
    assert.throws(() => graphicOptions(args));
  }
  assert.equal(graphicOptions(["--gallery", "--cpp"]).cpp, true);
  const base = ["--render=armillary", "--cpp"];
  for (const macro of [false, true]) for (const alpha of [false, true]) {
    const flags = [...base, ...(macro ? ["--macro"] : []), ...(alpha ? ["--alpha"] : [])];
    const name = "armillary-cpp" + (macro ? "-macro" : "") + (alpha ? "-alpha" : "");
    const { artwork, previews } = graphicOptions([...flags, "--motion"]);
    assert.equal(artwork.name, name);
    assert.equal(artwork.macro, macro);
    assert.equal(artwork.alpha, alpha);
    assert.deepEqual([...previews.get(artwork.shot.frame)], [name]);
    const still = graphicOptions([...flags, "--at=0.6"]);
    assert.deepEqual([...still.previews.get(artwork.shot.start + 18)], [name + "-frame-000018"]);
  }
  const plate = "--plate=armillary";
  const episode = "--episode=absolute-shtuka";
  for (const args of [[plate], [plate, "--episode=sun-path"], [episode, "--plate=../armillary"],
    [episode, "--plate="], [plate, episode, "--composition=Other"]]) {
    assert.throws(() => renderOptions(args));
  }
  assert.equal(renderOptions([episode, plate]).plate, "armillary");
  assert.equal(renderOptions([episode]).plate, undefined);
});

test("sparse and full exports follow the cue between frames through the last frame of the chapter", () => {
  const cut = { fps: 30, totalFrames: 600, stations: [{ id: "primes", startSec: 4, endSec: 11 }],
    phrases: [{ id: "all", stationId: "primes", startSec: 6.249 }] };
  const plan = ringFrames(cut);
  const selection = ringFrames(cut, [330, 329, 180, 181, 181]);
  assert.deepEqual(selection, [plan[0], plan.at(-1)]);
  assert.equal(selection[0].frame, 181);
  assert.equal(selection[0].time, 181/30 - (6.249 - .24));
  assert.equal(selection[1].frame, 329);
  assert.deepEqual(ringPose(selection[0].time), ringPose(plan[0].time));
  assert.notDeepEqual(ringPose(selection[0].time), ringPose(0));
  assert.deepEqual(ringPose(0).map(p => p.n), primes);
  assert.equal(new Set(primes).size, 8);
  for (const n of primes) for (let i = 2; i * i <= n; i++) assert(n % i !== 0);
  cut.phrases[0].stationId = "missing";
  assert.throws(() => ringStart(cut));
});

test("the C++ notes credit the lens study without changing the live edit", () => {
  const edition = "AbsoluteShtuka-16x9-armillary-cpp";
  const standard = readFilm("absolute-shtuka", { audio: false });
  const alt = readFilm("absolute-shtuka", { edition, audio: false });
  assert.deepEqual(standard.cut, alt.cut);
  assert.deepEqual(standard.score, alt.score);
  for (const produce of [notes, chapterMetadata]) {
    assert(!produce(standard).includes("watch study 613"));
    assert(produce(alt).includes("watch study 613"));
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
  assert.equal(data.sources.cpp.notice, readFileSync(new URL("./cpp-styles.LICENSE", import.meta.url), "utf8"));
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
