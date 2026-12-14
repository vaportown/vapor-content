import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { test } from "node:test";
import { Script } from "node:vm";
import { editClock } from "../src/engine/edit.ts";
import { films } from "../src/episodes/catalog.ts";
import { ringSize } from "../src/engine/studies/rings.ts";
import { readFilm } from "./film.mjs";
import { comparison, comparePage, verifyComparison } from "./compare.mjs";
import { program, verifyActivity } from "./films.mjs";
import { labPage } from "./perplexity.mjs";
import { shtukaPage } from "./shtuka.mjs";
import { archiveReview, verifyPath } from "./archive.mjs";
import { reviewAssets, verifyReview } from "./review-assets.mjs";
import { reviewPage } from "./film-review.mjs";

const all = Object.keys(films);
const available = () => true;

test("the comparison uses the same pose range and clipping window as the film", () => {
  const id = "absolute-shtuka";
  const { cut } = readFilm(id, { audio: false });
  const chapter = cut.stations.find(s => s.id === "primes");
  const plan = comparison(id,"armillary");
  const start = editClock(cut).beat("all") - .24;
  assert.equal(plan.first, Math.max(Math.floor(start * cut.fps) + 1, Math.ceil(chapter.startSec * cut.fps)));
  assert.equal(plan.first + plan.count, Math.ceil(chapter.endSec * cut.fps));
  assert.equal(cut.stations[plan.chapter - 1],chapter);
  assert(plan.poster < plan.count && plan.poster > 0);
  assert(plan.captions.every(([p,q,text]) => p < plan.count && q > 0 && p < q && text));
  const { x, y, size } = plan.focus;
  assert.equal(size,ringSize);
  assert(x >= size/2 && y >= size/2 && x + size/2 <= 1920 && y + size/2 <= 1080);
  assert.throws(() => comparison("sun-path","armillary"), /Use --episode/);
  assert.throws(() => comparison(id,".."), /Use --episode/);
  const clip = Buffer.from("two views");
  const html = comparePage(plan,clip);
  assert(html.includes("data:video/mp4;base64,"+clip.toString("base64")));
  assert(!/@@[A-Z]+@@|<img |<script[^>]*src=/.test(html));
  const js = html.split("<script>")[1].split("</script>")[0];
  new Script(js);
  for (const [,name] of js.matchAll(/\$\("([\w-]+)"\)/g)) assert(html.includes('id="'+name+'"'));
});

test("a comparison follows the approved exports through a retake or change of timing", () => {
  const root = mkdtempSync(resolve(realpathSync(tmpdir()),"vapor-pair-"));
  try {
    mkdirSync(resolve(root,"out"));
    const plan = comparison("absolute-shtuka","armillary");
    const inputs = { original: "first", edition: "second" };
    const html = comparePage(plan,Buffer.from("two versions"),inputs);
    const name = "out/" + plan.stem + ".html";
    const path = resolve(root,name);
    writeFileSync(path,html);
    const approved = new Map([["out/" + plan.original + ".mp4","first"]]);
    verifyComparison(root,plan,approved);
    assert.match(approved.get(name),/^[a-f0-9]{64}$/);
    const check = () => verifyComparison(root,plan,approved);
    approved.set("out/" + plan.edition + ".mp4","other");
    assert.throws(check,/compare again/);
    approved.set("out/" + plan.edition + ".mp4","second");
    check();
    assert.throws(() => verifyComparison(root,{...plan,first:plan.first+1},approved),/compare again/);
    writeFileSync(path,html.replace("mp4;base64,","mp4;base64,AAAA"));
    assert.throws(check,/compare again/);
    writeFileSync(path,html);
    approved.set("out/" + plan.original + ".mp4","retake");
    assert.throws(check,/compare again/);
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});

test("each link in the travel copy stays in the explicit file list", () => {
  const { html, files } = program(all, { available, portable:true });
  assert(!/@@[A-Z]+@@/.test(html));
  assert(!html.includes("armillary-cpp.review"));
  assert(!files.some(path=>/mix\.wav|cache|takes|npz/.test(path)));
  for (const [,url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (!url.startsWith("https://")) assert(files.includes(url.split("#")[0]), url);
  }
  for (const [id, stem] of Object.entries(films)) {
    assert(files.includes("out/"+stem+".review.html"));
    for (const part of ["narration","score"]) assert(files.includes("public/audio/"+id+"-"+part+".wav"));
    const {cut} = readFilm(id, { audio: false });
    const at = Number(html.split(stem+".mp4#t=")[1].split('"')[0]);
    assert(cut.phrases.some(p=>p.clipStartSec===at));
  }
  for (const stem of ["Perplexity", "AbsoluteShtuka"]) assert(files.includes("out/" + stem + "-16x9.lab.html"));
  assert(files.includes("out/AbsoluteShtuka-16x9-armillary-compare.html"));
  assert(files.includes("out/Atmosphere-16x9.mp4"));
  const local = program(all, {available});
  assert(local.html.includes('href="AbsoluteShtuka-16x9-armillary-cpp.review.html"'));
  const single = program(["sun-path"], {available:()=>false});
  assert(!/Graphics library|<h2>|Perplexity|Atmosphere|AbsoluteShtuka/.test(single.html));
  assert(single.files.every(p=>p.includes("SunPath")||p.includes("sun-path")));
  assert.throws(()=>program(["../foo"],{available}), /Unknown film/);
  assert.throws(()=>program(["toString"],{available}), /Unknown film/);
  assert.throws(()=>program(["perplexity","perplexity"],{available}), /once each/);
});

test("replacing a master, chapter still, transcript, or reviewed edition stops packaging", async () => {
  const root = mkdtempSync(resolve(realpathSync(tmpdir()),"vapor-matched-"));
  try {
    const episode = "sun-path", id = films[episode];
    const film = readFilm(episode, { audio: false });
    const { files } = program([episode], { available: () => false });
    for (const file of files) {
      const target = resolve(root, file);
      mkdirSync(resolve(target,".."),{ recursive: true });
      writeFileSync(target,"original");
    }
    const name = "out/" + id + ".review.html";
    const approved = new Map();
    await assert.rejects(verifyReview(root,film,id,approved),/review and the film/);
    const result = await reviewAssets(root,film,id);
    const html = reviewPage(film,id,{flashes:[],lufs:-16.5,peak:-2}, result.edit);
    writeFileSync(resolve(root,name),html);
    await verifyReview(root,film,id,approved);
    assert.equal(approved.get("public/audio/sun-path-score.wav"),film.score.scoreSha256);
    assert.equal(approved.get("public/audio/sun-path-narration.wav"),film.cut.audioSha256);
    for (const file of files.filter(f=>f.endsWith(".mp4") || f.endsWith(".en.vtt") || f.includes("-01-") || f.endsWith("-cover.png"))) {
      writeFileSync(resolve(root,file),"replacement");
      await assert.rejects(verifyReview(root,film,id,approved),/review and the film/);
      writeFileSync(resolve(root,file),"original");
    }
    const notes = structuredClone(film);
    notes.sources.notes[0].text += " Revised.";
    await assert.rejects(verifyReview(root,notes,id,approved),/review and the film/);
    await verifyReview(root,film,id,approved);
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});

test("optional activities match the film's calculations before travelling", async () => {
  const root = mkdtempSync(resolve(realpathSync(tmpdir()),"vapor-activity-"));
  try {
    mkdirSync(resolve(root,"out"));
    const approved = new Map();
    for (const [id, html] of [["perplexity",labPage()], ["absolute-shtuka",shtukaPage()]]) {
      const name = "out/" + films[id] + ".lab.html";
      await verifyActivity(root,id,approved);
      assert(!approved.has(name));
      writeFileSync(resolve(root,name),html);
      await verifyActivity(root,id,approved);
      assert.match(approved.get(name),/^[a-f0-9]{64}$/);
      writeFileSync(resolve(root,name),html.replace("<title>","<title>First cut "));
      await assert.rejects(verifyActivity(root,id,approved), /Refresh the companion/);
    }
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});

test("a failed pack preserves the previous archive and excludes private files", async () => {
  const root = mkdtempSync(resolve(realpathSync(tmpdir()),"vapor-review-"));
  try {
    mkdirSync(resolve(root,"out"));
    for (const path of [".env","out/takes/id.npz","out/../a.mp4","out/review.zip",
        "public/audio/ref.wav","public/audio/test-mix.wav"]) {
      assert.throws(()=>verifyPath(root,path),/Unexpected review path/);
    }
    const name = "out/Test.mp4";
    writeFileSync(resolve(root,name),"short");
    const sibling = "out/Link.mp4";
    symlinkSync(resolve(root,name),resolve(root,sibling));
    const opt = { files: [name], html: "test" };
    const archive = await archiveReview(root,opt);
    const read = (...args) => execFileSync("unzip",args,{encoding:"utf8"});
    assert.equal(read("-Z1",archive),"VaporFilms.html\nout/Test.mp4\nSHA256SUMS\n");
    assert.equal(read("-p",archive,name),"short");
    assert.match(read("-p",archive,"SHA256SUMS"),/^[0-9a-f]{64}  out\/Test.mp4$/m);
    const previous = readFileSync(archive);
    await assert.rejects(archiveReview(root,{...opt,files:[sibling]}), /Expected a local/);
    await assert.rejects(archiveReview(root,{...opt,files:[name,name]}), /distinct/);
    await assert.rejects(archiveReview(root,opt,new Map([[name, "old bytes"]])), /File changed/);
    assert.deepEqual(readFileSync(archive),previous);
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});
