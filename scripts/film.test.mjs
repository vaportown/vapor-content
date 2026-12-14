import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import test from "node:test";
import { Script } from "node:vm";
import { captionLines, ease, editClock, handoff, lineAt } from "../src/engine/edit.ts";
import { planShore, renderShore } from "../src/engine/shore.ts";
import { component, frameRms, musicGain, planTones, toneFocus, toneLevel } from "../src/engine/sound.ts";
import { doubled, original, polynomial, power, products } from "../src/episodes/absolute-shtuka/examples.ts";
import { incident, radians, reflected, tiltDensity } from "../src/episodes/sun-path/optics.ts";
import { checkStreams, correlation } from "./check-film.mjs";
import { checkCut, readFilm, storyDigest } from "./film.mjs";
import { recordingTime, reviewPage } from "./film-review.mjs";
import { chapterMetadata, notes, subtitles } from "./film-delivery.mjs";
import { brokenWash, comparePicture, flashPixels, frameRanges, missingInk } from "./film-picture.mjs";
import { batches, reviewBatch } from "./film-capture.mjs";
import { stillsFor } from "./film-previews.mjs";
import { forumAtFrame } from "./scene-frame.mjs";
import { compositions, coverId, coverText, films } from "../src/episodes/catalog.ts";

const episode = "absolute-shtuka";
const film = readFilm(episode, { audio: false });
const { cut, script, score, lines } = film;
const { beat, cue, station } = editClock(cut);

test("a cover uses the full film title and a separate still composition", () => {
  const seen = new Set(compositions.values());
  for (const [id, runs] of Object.entries(coverText)) {
    assert(Object.hasOwn(films, id));
    assert(runs.every(s => s.trim()));
    assert.equal(runs.join(" "), readFilm(id, { audio: false }).script.title);
    assert(!seen.has(coverId(id)));
    seen.add(coverId(id));
  }
});

test("every registered scored film passes preflight without private media", () => {
  assert.equal(compositions.size, new Set(compositions.values()).size);
  for (const id of Object.keys(films)) {
    const candidate = readFilm(id, { audio: false });
    assert.deepEqual(candidate.warnings, [], id);
    const { stations, totalFrames } = candidate.cut;
    for (const s of candidate.script.stations) assert.ok(s.preview, "Choose a preview for " + s.id);
    assert.equal(stillsFor(candidate.cut, [], totalFrames, candidate.script).size, stations.length);
    assert.ok(subtitles(candidate).startsWith("WEBVTT"));
  }
});

test("a named edit disallows duplicate, missing, approximate, or ambiguous anchors", () => {
  assert.throws(() => editClock({ phrases: [cut.phrases[0], cut.phrases[0]] }), /duplicate/);
  assert.throws(() => beat("typo"), /No cue/);
  assert.throws(() => beat("sorry", "sorr"), /got 0/);
  assert.throws(() => beat("marks", "three"), /got 2/);
  assert.throws(() => beat("marks", "three", 3), /got 2/);
  assert.equal(beat("sorry", "SORRY"), cue("sorry").words.at(-1).startSec);
  assert.ok(beat("marks", "three", 2) > beat("marks", "three", 1));
  for (const { id, startSec } of cut.stations) assert.equal(station(startSec).id, id);
  assert.throws(() => station(cut.totalDurationSec));
  assert.equal(station((cut.totalFrames - 1) / cut.fps).id, "coda");
});

test("preview frames track named cues and preserve station order after a retake", () => {
  const previews = stillsFor(cut, [], cut.totalFrames, script);
  assert.equal(previews.size, cut.stations.length);
  for (const [i, scene] of script.stations.entries()) {
    const frame = Math.round((beat(scene.preview.cue) + scene.preview.offset) * cut.fps);
    assert.ok(previews.get(frame).has(String(i + 1).padStart(2, "0") + "-" + scene.id));
    assert.equal(station(frame / cut.fps).id, scene.id);
  }
  const revised = structuredClone(cut);
  revised.phrases.find(p => p.id === script.stations[0].preview.cue).startSec += 1;
  const first = previews.keys().next().value;
  assert.ok(stillsFor(revised, [], cut.totalFrames, script).has(first + cut.fps));
  const bad = structuredClone(script);
  bad.stations[0].preview.cue = "next";
  assert.throws(() => stillsFor(cut, [], cut.totalFrames, bad), /preview/);
});

test("the Forum snapshot and the burned caption show the same clause", () => {
  const all = lines.flatMap(l => l.words.map(w => w.text));
  assert.deepEqual(all, cut.phrases.flatMap(p => p.text.split(/\s+/)));
  assert.ok(lines.length > cut.phrases.length);
  for (const line of lines) {
    assert.ok(line.words.length);
    assert.ok(line.words.map(w => w.text).join(" ").length <= 42);
    assert.equal(lineAt(lines, line.startSec), line);
    assert.notEqual(lineAt(lines, line.endSec), line);
  }
  assert.deepEqual(film.warnings, []);
  const frame = Math.ceil(beat("once", "keep") * cut.fps);
  const panel = JSON.parse(forumAtFrame(frame, episode).split("\n")[1]);
  assert.equal(Object.fromEntries(panel.rows)["Caption cue"], "Keep one of each.");
  const modified = { ...cue("once"), text: "Wrong\nwords" };
  assert.throws(() => captionLines([modified]), /Caption/);
});

test("captions do not blink off between two nearby phrases", () => {
  const phrases = [0, 1.4, 4].map(startSec => ({
    text: "Hold", words: [{ text: "Hold", startSec, endSec: startSec + 1 }],
  }));
  const [a, b, c] = captionLines(phrases);
  assert.equal(a.endSec, b.startSec);
  assert.ok(c.startSec - b.endSec > 1);
});

test("a fast caption can borrow a few milliseconds of preceding silence without moving a word", () => {
  const timed = (text,startSec,endSec) => ({text,startSec,endSec});
  const words = [timed("abcdefghijklmnopqrstuvwx",1,1.92),timed("next",1.94,3)];
  const input = { text: words.map(w=>w.text).join("\n"), words };
  const [first,second] = captionLines([input]);
  assert.equal(first.endSec,second.startSec);
  assert(first.endSec-first.startSec >= 1);
  assert.equal(first.words[0].startSec,1);
  assert(first.startSec >= .8);
  const blocked = captionLines([{text:"preceding",words:[timed("preceding",0,.9)]},input]);
  assert.equal(blocked[1].startSec,1-.075);
  assert.equal(blocked[0].endSec,blocked[1].startSec);
});

test("two labels never occupy the same baseline at once", () => {
  assert.equal(ease(1 - 1 / 30, 1, 0), 0);
  assert.equal(ease(1, 1, 0), 1);
  assert.equal(ease(1 + 1 / 30, 1, 0), 1);
  for (let i = 0; i <= 100; i++) {
    const { outgoing, incoming } = handoff(i / 100);
    assert.equal(outgoing * incoming, 0);
  }
  assert.equal(handoff(0).outgoing, 1);
  assert.equal(handoff(1).incoming, 1);
});

test("review applies to the words and order, independently of the performance", () => {
  const next = structuredClone(script);
  const a = next.stations[0].cues[0];
  a.display = a.display.replace("files. ", "files.\n");
  a.pause_after += 1;
  a.take = 32;
  assert.equal(storyDigest(next), storyDigest(script));
  a.speak = "One file.";
  assert.throws(() => checkCut({ ...film, script: next }), /Review the changed script/);
  const absent = structuredClone(film.sources);
  absent.notes.pop();
  assert.throws(() => checkCut({ ...film, sources: absent }), /Missing source/);
  const uncited = structuredClone(film.sources);
  uncited.notes[0].references = [];
  assert.throws(() => checkCut({ ...film, sources: uncited }), /Cite/);
  assert.equal(film.sources.notes.at(-1).kind, "hypothesis");
});

test("a stale generated caption, word timestamp, station, score, or tone fails preflight", () => {
  for (const [change, issue] of [
    [f => f.cut.phrases[0].words[0].text = "Different", /Caption/],
    [f => f.cut.phrases[0].words[1].startSec = 0, /word time/],
    [f => f.cut.phrases[0].clipEndSec = 90, /Recording/],
    [f => f.cut.stations[1].startSec += .01, /boundary/],
    [f => f.score.frameEnergy.pop(), /clocks/],
    [f => f.score.frameEnergy[0] = NaN, /clocks/],
    [f => f.score.tones.push({ hz: 220 }), /listening/],
    [f => f.score.strikes[0].note += 1, /strike/],
  ]) {
    const candidate = structuredClone(film);
    change(candidate);
    assert.throws(() => checkCut(candidate), issue);
  }
});

test("stale script, soundtrack, and WAV bytes fail independently of duration", t => {
  const root = mkdtempSync(resolve(tmpdir(), "film-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const src = "src/episodes/" + episode;
  const dir = resolve(root, src);
  mkdirSync(dir, { recursive: true });
  mkdirSync(resolve(root, "public/audio"), { recursive: true });
  for (const file of ["script", "narration.generated", "score.generated", "soundtrack", "sources"]) {
    copyFileSync(resolve(import.meta.dirname, "..", src, file + ".json"), resolve(dir, file + ".json"));
  }
  const check = () => readFilm(episode, { root, audio: false });
  assert.doesNotThrow(check);
  assert.throws(() => readFilm("../outside", { root }), /episode/);
  writeFileSync(resolve(root, "public", cut.audioFile), "wrong recording");
  assert.throws(() => readFilm(episode, { root }), /Stale/);
  for (const file of ["script", "soundtrack", "narration.generated"]) {
    const path = resolve(dir, file + ".json");
    const bytes = readFileSync(path);
    writeFileSync(path, bytes + " ");
    assert.throws(check, /changed/);
    writeFileSync(path, bytes);
  }
  const digest = value => createHash("sha256").update(value).digest("hex");
  const mock = JSON.stringify({ ...cut, audioSha256: digest("narration") });
  writeFileSync(resolve(dir, "narration.generated.json"), mock);
  writeFileSync(resolve(dir, "score.generated.json"), JSON.stringify({
    ...score, narrationSha256: digest(mock), audioSha256: digest("mix"), scoreSha256: digest("score"),
  }));
  const audio = part => resolve(root, "public/audio", episode + "-" + part + ".wav");
  for (const part of ["narration", "score", "mix"]) writeFileSync(audio(part), part);
  assert.doesNotThrow(() => readFilm(episode, { root }));
  for (const part of ["score", "mix"]) {
    writeFileSync(audio(part), "old");
    assert.throws(() => readFilm(episode, { root }), /Stale/);
    writeFileSync(audio(part), part);
  }
});

test("the worked examples are computed, including the shared-prime counterexample", () => {
  assert.deepEqual(original.groups, [[3], [5, 5, 5], Array(7).fill(2)]);
  assert.deepEqual(original.primes, [2, 3, 5]);
  assert.equal(original.product, 30);
  assert.equal((original.product ** power).toFixed(2), "31.04");
  assert.ok(original.values[2] > original.product ** power);
  assert.ok(original.values[2] > 4 * original.product);
  assert.equal(doubled.product, original.product);
  assert.ok(doubled.groups.every(g => g.includes(2)));
  for (const x of [-3, -1, 0, 1, 2]) assert.ok(polynomial(x) === (x - 1) * (x + 1));
  assert.deepEqual(products, [[11, 14], [13, 12]]);
});

test("protect whole takes and short gaps, then swell in a breather", () => {
  const phrases = [{ clipEndSec: 1 }, { clipStartSec: 1.54, clipEndSec: 2.4 },
    { clipStartSec: 5.2, clipEndSec: 6.7 }];
  const g = musicGain({ phrases, totalDurationSec: 7 }, 8, 100, 700);
  assert.ok(g.slice(0, 248).every(v => v === 1));
  assert.ok(g.slice(510).every(v => v === 1));
  assert.ok(Math.abs(g[370] - 10 ** .4) < .0001);
  assert.throws(() => musicGain(cut, NaN, 100, 700));
  assert.throws(() => musicGain(cut, 21, 100, 700));
});

test("RMS follows stereo power even when the channels cancel in mono", () => {
  const left = new Float32Array(48000).fill(.036);
  const right = left.map(v => -v);
  const power = fps => frameRms(left, right, 48000, fps, fps);
  assert.deepEqual(power(30), frameRms(left, left, 48000, 30, 30));
  assert.ok(power(30)[0] > 0);
  assert.equal(power(24).at(-1), power(60).at(-1));
});

// A listening lesson can interleave chords and solo tones with speech.
const lesson = { totalDurationSec:13, phrases:["listen","air","together","done"].map((id,i)=>({
  id, clipStartSec:i*3.5, clipEndSec:i*3.5+1,
})) };
const exampleTones = planTones(lesson, ["listen","air","together"].map((after,i)=>({
  after, pattern:i===1 ? "separate":"chord", hz:[220,275,330],
})));
test("the exact tones heard in each gap govern the display", () => {
  const chord = exampleTones.filter(t => t.after === "listen");
  const tones = exampleTones.filter(t => t.after === "air");
  assert.deepEqual(tones.map(t => t.hz), [220, 275, 330]);
  assert.deepEqual(chord.map(t => t.hz), tones.map(t => t.hz));
  assert.equal(new Set(chord.map(t => t.startSec)).size, 1);
  assert.ok(tones[0].startSec > lesson.phrases[1].clipEndSec && tones.at(-1).endSec < lesson.phrases[2].clipStartSec);
  for (const tone of exampleTones) {
    assert.equal(toneLevel(tone, tone.startSec), 0);
    assert.equal(toneLevel(tone, tone.endSec), 0);
    assert.equal(toneLevel(tone, tone.startSec + .19), tone.gain);
    assert.equal(component(tone.hz, .25 / tone.hz), 1);
    assert.ok(lesson.phrases.every(p => p.clipEndSec <= tone.startSec || p.clipStartSec >= tone.endSec));
  }
  const entry = { after: "listen", pattern: "separate", hz: [220] };
  assert.throws(() => planTones(lesson, [entry, entry]), /one listening/);
  assert.throws(() => planTones(lesson, [{ ...entry, hz: [17000] }]), /Invalid/);
  assert.throws(() => planTones(cut, [{ ...entry, after: "files" }]), /longer pause/);
});

test("a solo hands the light to the next wave without a dark frame at the attack", () => {
  const tones = exampleTones.filter(t => t.after === "air");
  const { startSec, endSec } = tones[0];
  assert.deepEqual(toneFocus(tones, startSec - .2), [1, 1, 1]);
  assert.deepEqual(toneFocus(tones, startSec + .2), [1, 0, 0]);
  assert.deepEqual(toneFocus(tones, endSec + .2), [0, 1, 0]);
  assert.deepEqual(toneFocus(tones, tones.at(-1).endSec + .2), [1, 1, 1]);
  for (const fps of [24, 30, 60]) {
    let last = [1, 1, 1];
    for (let i = Math.floor((startSec - .2) * fps); i <= (tones.at(-1).endSec + .2) * fps; i++) {
      const light = toneFocus(tones, i / fps);
      assert(light.reduce((sum, x) => sum + x, 0) >= .999);
      assert(light.every((x, j) => x >= 0 && x <= 1 && Math.abs(x - last[j]) < .26));
      last = light;
    }
  }
});

test("a one-microsecond media clock error keeps the recorded line selected", () => {
  assert.equal(recordingTime(32.659999), 32.66);
  assert.equal(recordingTime(32.660001), 32.66);
  assert.equal(recordingTime(32.65995), 32.65995);
  assert.equal(recordingTime(32.6605), 32.6605);
  for (const id of Object.keys(films)) {
    const { cut } = readFilm(id, { audio: false });
    for (const { clipStartSec } of cut.phrases) {
      assert.equal(recordingTime(clipStartSec - 1e-6), clipStartSec);
    }
  }
});

test("review pages seek by recording, link each line to its evidence, and keep relative tracks", () => {
  for (const [episode, id] of Object.entries(films)) {
    const movie = readFilm(episode, { audio: false });
    const { cut, score, sources } = movie;
    const flashes = episode === "sun-path" ? [] : [6, 7, 8, 22];
    const title = "</script><script>invalid()";
    movie.script.title = title;
    const html = reviewPage(movie, id, { flashes, lufs: -16, peak: -2 });
    assert(!html.includes(title));
    assert(!/@@[A-Z]+@@/.test(html));
    const data = JSON.parse(html.match(/id="data">(.*?)<\/script>/s)[1]);
    assert.equal(data.title, title);
    assert.equal(data.totalFrames, cut.totalFrames);
    assert.deepEqual(data.flags, flashes.length ? ["6-8", "22"] : []);
    assert.deepEqual(data.energy, score.frameEnergy);
    assert.deepEqual(data.tracks, [id + ".mp4", "../public/audio/" + episode + "-narration.wav",
      "../public/audio/" + episode + "-score.wav"]);
    const { station } = editClock(cut);
    for (const chapter of data.chapters) {
      const visible = chapter.first;
      assert(Number.isSafeInteger(visible));
      assert.equal(station(visible / cut.fps).id, chapter.id);
      if (visible) assert.notEqual(station((visible - 1) / cut.fps).id, chapter.id);
    }
    assert.equal(data.cues.length, cut.phrases.length);
    for (const [i, cue] of data.cues.entries()) {
      const chapter = data.chapters[cue.chapter];
      const p = cut.phrases[i];
      assert.equal(chapter.id, p.stationId);
      assert(chapter.poster.startsWith("stills/" + id + "-") && chapter.poster.endsWith("-" + p.stationId + ".png"));
      assert.deepEqual([cue.start, cue.end, cue.id, cue.text], [p.clipStartSec, p.clipEndSec, p.id, p.text]);
      assert(sources.notes[cue.note].cues.includes(cue.id));
      const limit = Math.min(cut.stations[cue.chapter].endSec, cut.phrases[i+1]?.clipStartSec ?? Infinity);
      assert(cue.end <= cue.voiceEnd && cue.voiceEnd <= cue.loopEnd && cue.loopEnd <= limit);
      for (const tone of score.tones.filter(t => t.after === cue.id)) assert(tone.endSec <= cue.loopEnd);
    }
    if (sources.story) {
      for (const role of ["evidence","finding","test","limit","payoff"]) {
        assert(data.cues.some(cue => cue.id === data.sources.story[role].id));
      }
    }
    const js = html.split("<script>")[1].split("</script>")[0];
    new Script(js);
    assert(js.includes(recordingTime.toString()));
    for (const [,key] of js.matchAll(/\$\("([-\w]+)"\)/g)) assert(html.includes('id="' + key + '"'), key);
  }
});

test("the release includes synchronized tone subtitles, chapter marks, and evidence", () => {
  const vtt = subtitles({ cut:lesson, score:{ tones:exampleTones }, lines:[] });
  assert.match(vtt, /^WEBVTT\n\n/);
  assert.equal(vtt.match(/\[Chord, 220, 275, 330 Hz\]/g).length, 2);
  assert.equal(vtt.match(/\[Tone, \d+ Hz\]/g).length, 3);
  const times = subtitles(film).matchAll(/^([\d:.]+) --> ([\d:.]+)$/gm);
  let prior = "", count = 0;
  for (const [, start, end] of times) {
    assert.ok(start >= prior && start < end);
    prior = end;
    count++;
  }
  assert.equal([...vtt.matchAll(/ --> /g)].length,5);
  assert.equal(count, lines.length);
  assert.equal(chapterMetadata(film).match(/\[CHAPTER\]/g).length, cut.stations.length);
  assert.equal(notes(film).match(/^## \d\d:/gm).length, cut.stations.length);
  assert.match(notes(film), /CC BY-SA 4\.0/);
  assert.match(notes(film), /#519575/);
  const plain = subtitles({ ...film, score: { tones: [] },
    lines: [{ startSec: 1, endSec: 2, words: [{ text: "<x> & y" }] }] });
  assert.match(plain, /&lt;x&gt; &amp; y/);
});

test("stream checks reject timing drift even if the file opens", () => {
  const stream = { codec_type: "video", codec_name: "h264", width: 1920, height: 1080,
    pix_fmt: "yuv420p", nb_frames: cut.totalFrames, avg_frame_rate: cut.fps + "/1",
    duration: cut.totalFrames / cut.fps };
  const audio = { codec_type: "audio", codec_name: "aac", channels: 2, sample_rate: 48000,
    duration: cut.totalDurationSec };
  const chapters = cut.stations.map(s => ({ tags: { title: film.sources.chapters[s.id] }, start_time: s.startSec }));
  const inspect = () => checkStreams({ streams: [stream, audio], chapters, format: { tags: { title: script.title } } }, film);
  inspect();
  audio.duration -= .15;
  assert.throws(inspect, /stereo/);
  audio.duration += .15;
  stream.nb_frames--;
  assert.throws(inspect, /picture/);
  assert.ok(correlation([.1, .2, .3], [.2, .4, .6]) > .999);
  assert.ok(correlation([.1, .2, .3], [.3, .2, .1]) < .8);
});

test("a dropped layer produces a one-frame flash while a cut does not", () => {
  const dark = [8, 11, 12, 8], label = [220, 230, 240, 10];
  assert.equal(flashPixels(label, dark, label), 3);
  assert.equal(flashPixels(label, dark, dark), 0);
  assert.equal(comparePicture(dark, label).large, .75);
  assert.equal(comparePicture(dark, dark).mean, 0);
  const scroll = Array.from({ length: 120 }, (_, i) => 300 + i);
  assert.equal(frameRanges([2, ...scroll, 488, 489, 1192]), "2, 300-419, 488-489, 1192");
});

test("capture batches share boundary frames and encode each timestamp once", () => {
  for (const frames of [1, 2, 3, 5, 6, 7, 35, 41]) {
    const draws = [], writes = [], sequence = Array.from({ length: frames }, (_, i) => i);
    for (const { start, end, first, fresh, until } of batches(frames, 3)) {
      draws.push(...sequence.slice(fresh, until));
      writes.push(...sequence.slice(start, end));
      assert.equal(first, Math.max(0, start - 1));
      assert.equal(until, Math.min(end + 1, frames));
    }
    assert.deepEqual(draws, sequence);
    assert.deepEqual(writes, sequence);
  }
});

test("capture retries the actual missing frame and fails closed on persistent caption loss", async () => {
  const one = { cut: { fps: 1 }, lines: [{ startSec: 0, endSec: 5, words: [{ text: "A" }] }] };
  const batch = { start: 1, end: 4 };
  const dark = new Uint8Array(320 * 180);
  const letter = dark.slice();
  letter[165 * 320 + 160] = 255;
  const data = [letter, dark, letter, dark, letter];
  const read = () => i => data[i];
  await assert.rejects(reviewBatch(one, batch, read, async () => {}), /caption after recapture/);
  assert.deepEqual(await reviewBatch(one, batch, read, async frames => {
    assert.deepEqual(frames, [1, 3]);
    for (const i of frames) data[i] = letter;
  }), []);
  data[3] = new Uint8Array(320 * 180).fill(187);
  data[3][165 * 320 + 160] = 10;
  data[3].fill(0, -320);
  assert.deepEqual(await reviewBatch(one, batch, read, async frames => {
    assert.deepEqual(frames, [3]);
  }), [3]);
});

test("a missing tile at either end of a caption cannot hide behind a high-contrast word", () => {
  for (const [paper, ink] of [[242, 120], [18, 192]]) {
    const frame = new Uint8Array(320 * 180).fill(paper);
    const cell = x => 165 * 320 + x;
    for (const x of [151, 155, 164, 169]) frame[cell(x)] = ink;
    assert.equal(missingInk(frame, "1a ö2"), -1);
    frame[cell(169)] = paper;
    assert.equal(missingInk(frame, "1a ö2"), 4);
    frame[cell(151)] = paper;
    assert.equal(missingInk(frame, "1a ö2"), 0);
  }
});

test("a second scored edit uses the same caption, source, and preview checks without tone events", () => {
  const example = readFilm("sun-path", { audio: false });
  assert.equal(example.cut.stations.length, 4);
  assert.deepEqual(example.warnings, []);
  assert.equal(stillsFor(example.cut, [], example.cut.totalFrames, example.script).size, 4);
  assert.equal(subtitles(example).match(/ --> /g).length, example.lines.length);
  assert.equal(example.score.tones.length, 0);
});

test("the mirror turns the reflected ray twice as far as the surface", () => {
  assert.equal(reflected(0), -incident);
  for (const angle of [-10, 3, 10]) {
    assert.equal(reflected(angle) - reflected(0), 2 * angle);
  }
});

test("the tilt curves integrate to one and recover the published variance of slope", () => {
  for (const wind of [2, 12]) {
    let mass = 0, moment = 0;
    for (let i = -899; i <= 899; i++) {
      const degrees = i / 10;
      const probability = tiltDensity(degrees, wind) / 10;
      mass += probability;
      moment += Math.tan(degrees * radians) ** 2 * probability;
    }
    assert.ok(Math.abs(1 - mass) < .000001);
    assert.ok(Math.abs(.00316 * wind - moment) < .000001);
  }
  assert.ok(tiltDensity(0, 2) > tiltDensity(0, 12));
  assert.ok(tiltDensity(20, 2) < tiltDensity(20, 12));
});

test("a dropped gradient beside an intact caption is visible on the last scan line", () => {
  for (const background of [12, 237]) {
    const frame = new Uint8Array(320 * 180).fill(background);
    assert.equal(brokenWash(frame), false);
    frame.fill(87, -320, -237);
    assert.equal(brokenWash(frame), true);
  }
});

test("a stereo wash follows its named words and stays out of listening gaps", () => {
  const config = film.soundtrack.shore;
  const plan = planShore(cut, config);
  assert.deepEqual(plan.crests.map(c => c.time), [beat("borrow", "crossed"), beat("bet", "explosion")]);
  assert.ok(plan.end === cue("next").clipStartSec);
  const { left, right } = renderShore(plan, 12000);
  assert.notDeepEqual(left, right);
  assert.deepEqual(renderShore(plan, 12000).left, left);
  assert.ok(left.every(Number.isFinite));
  assert.ok(left.slice(-2400).every(s => s === 0));
  assert.throws(() => planShore(cut, { ...config, lufs: -12 }));
  assert.throws(() => planShore(cut, { ...config, crests: [{...config.crests[0], x: -1}] }));
  const clash = structuredClone(film);
  clash.soundtrack.examples = [{ after:"bet", pattern:"chord", hz:[220,330] }];
  clash.score.tones = planTones(cut, clash.soundtrack.examples);
  assert.throws(() => checkCut(clash), /shore/);
});
