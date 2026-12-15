import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { captionAtTime, timeAtFrame } from "../src/engine/timing.ts";
import { poolLeaseFocus } from "../src/episodes/tla101/poolLeaseFocus.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const script = "src/episodes/tla101/script.json";
const generated = "src/episodes/tla101/narration.generated.json";
const example = "src/episodes/tla101/Tla101Spatial.tsx";
const diagram = "public/diagrams/pool-lease.svg";
const ribbon = "src/engine/TemporalCaptions.tsx";
const focus = "src/episodes/tla101/poolLeaseFocus.ts";
const codeBlock = "src/engine/CodeBlock.tsx";
const scene = "vapor_spec";
const model = "../vapor/specs/PoolLease.tla";
const cueClaims = ["model", "init", "acquire", "steps", "unique"].map(id => "tla101.pool." + id);
const shtuka = "src/episodes/absolute-shtuka";
const archiveScript = shtuka + "/script.json";
const archiveNarration = shtuka + "/narration.generated.json";
const archiveScreen = shtuka + "/Archive.tsx";
const archiveSource = shtuka + "/archive.json";
const lesson = "src/episodes/perplexity";

function read(path) {
  return readFileSync(join(root, path), "utf8");
}

function run(cwd, args, code = 0, message) {
  const argv = ["references", "coverage"].includes(args[0]) ? args : [...args, "--repo", "vapor=../vapor"];
  const result = spawnSync("cumulus", argv, { cwd, encoding: "utf8" });
  if (result.error) throw result.error;
  assert.equal(result.status, code, result.stderr || result.stdout);
  if (message) assert.match(result.stderr, message);
  return result.stdout;
}

// Keep both checkouts untouched when replaying a breaking edit.
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "cumulus-video-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cwd = join(dir, "content");
  for (const path of [
    "cumulus.json", "cumulus.reviews.json", ".github/workflows/content.yml", "scripts/review-content.mjs",
    "README.md", "AGENTS.md", "skills/vapor-video-explainer/SKILL.md", script, generated,
    archiveScript, archiveNarration, archiveScreen, archiveSource,
    ...["sums.ts", "figures.ts", "sources.json", "Race.tsx", "Arithmetic.tsx", "Clocks.tsx", "ShtukaDiagrams.tsx",
      "Primes.tsx", "Routes.tsx", "Proof.tsx", "Coda.tsx"].map(file => shtuka + "/" + file),
    "scripts/shtuka-lab.html",
    ...["measurements.ts", "sources.json", "script.json", "narration.generated.json",
      "Dates.tsx", "Charts.tsx", "Annual.tsx", "Ceiling.tsx", "Race.tsx", "Gap.tsx", "Tasks.tsx", "Stopwatches.tsx"].map(file => lesson + "/" + file),
    "scripts/perplexity-lab.html",
    example, diagram, "src/episodes/tla101/TlaFormalDiagrams.tsx", "src/engine/Diagram.tsx", focus, codeBlock, ribbon, "src/engine/timing.ts", "src/Root.tsx", "src/og/OgSeascapeBanner.tsx",
    "scripts/render-og.mjs", model, "../vapor/LICENSE",
  ]) {
    const dest = join(cwd, path);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(join(root, path), dest);
  }
  return cwd;
}

function chunks(cwd) {
  return run(cwd, ["chunks", "--jsonl"]).trim().split("\n").map(line => JSON.parse(line));
}

function pending(cwd) {
  return JSON.parse(run(cwd, ["check", "--summary", "--json"], 1));
}

test("an edited chart point reopens the film, captions, and companion together", t => {
  const cwd = fixture(t);
  const rows = chunks(cwd).filter(row => row.claim === "perplexity.loss");
  assert.deepEqual(new Set(rows.map(row => row.scene)), new Set(["dates", "loss", "pace", "ceiling", "race", "gap", "tasks", "clock"]));
  assert(rows.some(r => r.path === "scripts/perplexity-lab.html"));
  assert(rows.every(row => row.status === "ok" && row.assessment === "supported"));
  const script = lesson + "/script.json";
  const performance = JSON.parse(read(script));
  performance.stations[0].cues[0].pause_after += .2;
  writeFileSync(join(cwd, script), JSON.stringify(performance));
  run(cwd, ["check"]);
  const path = lesson + "/measurements.ts";
  writeFileSync(join(cwd, path), read(path).replace(".986]", ".987]"));
  assert.deepEqual(pending(cwd).map(row => [row.id, row.status]), [["perplexity.loss", "review"]]);
});

test("the sum, geometry, and cutoff reach the film and the offline calculator", t => {
  const cwd = fixture(t);
  const methods = chunks(cwd).filter(r => r.claim === "shtuka.methods");
  const { stations } = JSON.parse(read(archiveScript));
  assert.deepEqual(new Set(methods.map(r => r.scene)), new Set(stations.map(s => s.id).filter(s => s !== "archive")));
  assert(methods.every(row => row.status === "ok" && row.assessment === "supported"));
  assert(methods.some(r => r.path === "scripts/shtuka-lab.html"));
  assert.equal(new Set(methods.map(row => row.key)).size, methods.length);
  const path = shtuka + "/sums.ts";
  writeFileSync(join(cwd, path), read(path).replace("BigInt(c) ** 100n >", "BigInt(c) ** 100n >="));
  assert.deepEqual(pending(cwd).map(row => [row.id, row.status]), [["shtuka.methods", "review"]]);
});

test("the archive claim tracks each cue and its generated words", () => {
  const archive = JSON.parse(read(archiveSource));
  const { sources } = JSON.parse(read("cumulus.json")).claims["shtuka.archive"];
  assert.equal(sources.find(row => row.path === archiveSource).url, archive.url);
  assert.equal(archive.files.length, 41);
  assert.deepEqual(archive.files, [...new Set(archive.files)].sort());
  assert.ok(archive.files.includes("AbcInequalityRationals.lean"));
  assert.equal(archive.theorem, "theorem statement : Statement := sorry");

  const { stations } = JSON.parse(read(archiveScript));
  const position = stations.findIndex(s => s.id === "archive");
  const { cues } = stations[position];
  const { phrases } = JSON.parse(read(archiveNarration));
  const first = phrases.findIndex(p => p.stationId === "archive");
  const rows = chunks(root).filter(row => row.claim === "shtuka.archive");
  assert.ok(rows.some(row => row.path === archiveScreen && row.text.includes(">sorry</span>")));
  assert.ok(rows.some(row => row.path === "scripts/shtuka-lab.html"));
  assert.ok(rows.every(row => row.scene === "archive" && row.status === "ok" && row.assessment === "supported"));
  assert.equal(new Set(rows.map(row => row.key)).size, rows.length);
  const text = pointer => rows.find(row => row.pointer === pointer)?.text;
  for (const [i, cue] of cues.entries()) {
    const phrase = phrases[first + i];
    const pointer = "/stations/" + position + "/cues/" + i;
    assert.equal(phrase.id, cue.id);
    assert.equal(phrase.stationId, "archive");
    assert.equal(text(pointer + "/display"), cue.display);
    assert.equal(text(pointer + "/speak"), cue.speak);
    assert.equal(text("/phrases/" + (first + i) + "/text"), cue.display);
    assert.deepEqual(phrase.words.map(word => word.text), cue.display.split(/\s+/));
  }
  const at = phrases.findIndex(p => p.id === "sorry");
  assert.equal(text("/phrases/" + at + "/words/" + (phrases[at].words.length - 1) + "/text"), "“sorry.”");
});

test("retiming the archive preserves its passages while appending a file reopens review", t => {
  const cwd = fixture(t);
  const keys = () => chunks(cwd).map(row => row.key);
  const before = keys();
  const data = JSON.parse(read(archiveNarration));
  data.phrases.find(p => p.id === "sorry").words.at(-1).startSec += 0.01;
  writeFileSync(join(cwd, archiveNarration), JSON.stringify(data));
  run(cwd, ["check"]);
  assert.deepEqual(keys(), before);

  const archive = JSON.parse(read(archiveSource));
  archive.files.push("Extra.lean");
  writeFileSync(join(cwd, archiveSource), JSON.stringify(archive));
  assert.deepEqual(pending(cwd).map(row => [row.id, row.status]), [["shtuka.archive", "review"]]);
  assert.deepEqual(keys(), before);
});

test("a release plan reaches the same cue locations before and after narration", t => {
  const cwd = fixture(t);
  const registry = JSON.parse(read("cumulus.json"));
  const bare = join(cwd, "unbuilt");
  mkdirSync(bare);
  const index = chunks(cwd);
  function lookup(alias, expected) {
    const args = ["references", "--in", alias, "--json"];
    for (const dir of [bare, cwd]) writeFileSync(join(dir, "cumulus.json"), JSON.stringify(registry));
    const plan = JSON.parse(run(bare, [...args, "--registry-only"]));
    assert.equal(run(bare, args, 2, /document missing/), "");
    const report = JSON.parse(run(cwd, args));
    assert.deepEqual(plan, report.map(row => ({ ...row, occurrences: null })));
    assert.deepEqual(report.map(row => row.id).sort(), expected.toSorted());
    for (const { id, occurrences } of report) {
      const passages = index.filter(row => row.claim === id);
      assert.equal(occurrences.length, passages.length, id);
      for (const [i, hit] of occurrences.entries()) {
        const passage = passages[i];
        for (const field of ["path", "scene", "line", "pointer", "kind"]) {
          assert.equal(hit[field], passage[field], id + " " + field);
        }
        // A quote can select part of a longer caption or spoken sentence.
        assert.ok(passage.text.includes(hit.text), id);
      }
    }
    return report;
  }
  const direct = lookup("vapor", [...cueClaims, "tla101.pool.stale", "og.vapor.license"]);
  for (const row of direct) {
    const sources = registry.claims[row.id].sources;
    assert.deepEqual(row.direct, sources.flatMap(({ repository, path, url }, index) =>
      repository === "vapor" ? [{ index, path, repository, url: url ?? null }] : []));
  }
  assert.deepEqual(JSON.parse(run(bare, ["references", "--in", "vap", "--registry-only", "--json"], 1)), []);

  const lookupVapor = ["references", "--in", "vapor", "--json"];
  rmSync(join(cwd, generated));
  assert.equal(run(cwd, lookupVapor, 2, /narration\.generated\.json: document missing/), "");
  const beforeNarration = JSON.parse(run(cwd, [...lookupVapor, "--registry-only"]));
  assert.deepEqual(beforeNarration, direct.map(row => ({ ...row, occurrences: null })));
  copyFileSync(join(root, generated), join(cwd, generated));
  assert.deepEqual(JSON.parse(run(cwd, lookupVapor)), direct);

  // Give the station table its own checkout in this fixture. Only the scene
  // cites it. The five cues inherit that evidence and the cards stay out.
  const parent = "tla101.pool.scene";
  registry.claims[parent].sources.find(source => source.path === generated).repository = "voice";
  const [station, ...cues] = lookup("voice", [parent, ...cueClaims]);
  assert.equal(station.id, parent);
  assert.deepEqual(station.direct.map(hit => hit.path), [generated]);
  assert.deepEqual(station.occurrences, []);
  for (const row of cues) {
    assert.deepEqual(row.via, [parent]);
    assert.deepEqual(row.direct, []);
  }
});

test("filtering the five PoolLease captions blocks reviewed exports", t => {
  const cwd = fixture(t);
  const args = ["chunks", "tla101.pool.init", "--require-reviews", "--jsonl"];
  const before = run(cwd, args);
  assert.ok(before.includes("tla101.pool.init"));
  const narration = JSON.parse(read(generated));
  const cues = narration.phrases.filter(p => p.stationId === scene);
  const filtered = narration.phrases.filter(p => p.stationId !== scene);
  assert.equal(cues.length, cueClaims.length);
  for (const cue of cues) {
    const frame = Math.round((cue.startSec + cue.endSec) / 2 * narration.fps);
    const time = timeAtFrame(frame, narration);
    assert.equal(captionAtTime(narration.phrases, time), cue);
    assert.equal(captionAtTime(filtered, time), null);
  }
  const original = read(example);
  const dropped = original.replace("phrases={NARRATION.phrases}",
    'phrases={NARRATION.phrases.filter(p => p.stationId !== "vapor_spec")}');
  assert.notEqual(dropped, original);
  writeFileSync(join(cwd, example), dropped);
  assert.deepEqual(pending(cwd).filter(row => row.status === "failed").map(row => row.id), ["tla101.captions"]);
  assert.equal(run(cwd, args, 1), "");
  writeFileSync(join(cwd, example), original);
  const resized = read(ribbon).replace("portrait ? 32 : 38", "portrait ? 32 : 39");
  assert.notEqual(resized, read(ribbon));
  writeFileSync(join(cwd, ribbon), resized);
  assert.equal(run(cwd, args), before, "resizing the ribbon preserves the export");
});

test("the stale token guard reaches the caption, voice input, generated words, and diagram", t => {
  const cwd = fixture(t);
  const id = "tla101.pool.stale";
  const rows = chunks(cwd).filter(row => row.claim === id);
  const cue = JSON.parse(read(script)).stations[4].cues[2];
  assert.deepEqual(rows.filter(r => r.path === script).map(r => r.text), [cue.display, cue.speak]);
  assert.equal(rows.find(r => r.path === generated)?.text, cue.display);
  assert.equal(rows.filter(r => r.path === diagram).length, 2);
  assert.ok(rows.every(r => r.scene === "state_machine" && r.status === "ok"));
  writeFileSync(join(cwd, model), read(model).replace("tok < next_token", "tok <= next_token"));
  assert.deepEqual(pending(cwd).map(row => row.id), [id]);
  assert.equal(run(cwd, ["chunks", id, "--require-reviews", "--jsonl"], 1), "");
});

test("unmarked caption and speech edits point to the stale token claim without failing coverage", t => {
  const cwd = fixture(t);
  const data = JSON.parse(read(script));
  const cues = data.stations.find(s => s.id === "state_machine").cues;
  const pointer = "/stations/4/cues/" + cues.length;
  const compare = (current, prior) => {
    const args = ["coverage", "--against", prior, "--fail-on-loss", "--candidates", "--json"];
    const { candidates, gaps } = JSON.parse(run(current, args));
    assert.deepEqual(gaps, []);
    return candidates.map(r => [r.path, r.pointer, r.matches, r.change]);
  };
  cues.push({ display: "Replay RejectStaleToken.", speak: "Replay Reject Stale Token." });
  writeFileSync(join(cwd, script), JSON.stringify(data));
  const expected = change => ["/display", "/speak"].map(field =>
    [script, pointer + field, ["tla101.pool.stale"], change]);
  assert.deepEqual(compare(cwd, root), expected("added"));
  assert.deepEqual(compare(root, cwd), expected("removed"));
  cues.pop();
  cues[0].pause_after += 0.2;
  writeFileSync(join(cwd, script), JSON.stringify(data));
  assert.deepEqual(compare(cwd, root), []);
});

test("a misplaced code panel reopens the five cues even when the script stays the same", t => {
  const cwd = fixture(t);
  const original = read(example);
  const move = original.replace("left: BY_ID.vapor_spec!.x", "left: BY_ID.history!.x");
  assert.notEqual(move, original);
  writeFileSync(join(cwd, example), move);
  const rows = pending(cwd);
  assert.deepEqual(rows.filter(row => row.status === "failed").map(row => row.id), ["tla101.pool.scene"]);
  assert.deepEqual(rows.filter(row => row.status === "review").map(row => row.id).sort(), [...cueClaims].sort());
  writeFileSync(join(cwd, example), original.replace("left: BY_ID.history!.x", "left: BY_ID.behaviors!.x"));
  run(cwd, ["check"]);
});

test("exporting the one-line Spec highlight requires both inclusive endpoints", t => {
  const cwd = fixture(t);
  const args = ["chunks", "tla101.pool.steps", "--require-reviews", "--jsonl"];
  const before = run(cwd, args);
  assert.ok(before.includes("tla101.pool.steps"));
  const original = read(codeBlock);
  for (const bound of ["lineNo >= focusRange[0]", "lineNo <= focusRange[1]"]) {
    const exclusive = original.replace(bound, bound.replace("=", ""));
    assert.notEqual(exclusive, original);
    writeFileSync(join(cwd, codeBlock), exclusive);
    assert.equal(run(cwd, args, 1), "");
  }
  const resized = original.replace("fontSize * 0.72", "fontSize * 0.75");
  assert.notEqual(resized, original);
  writeFileSync(join(cwd, codeBlock), resized);
  assert.equal(run(cwd, args), before);
});

test("the PoolLease highlight follows whole identifiers in the recorded captions", () => {
  const narration = JSON.parse(read(generated));
  const words = narration.phrases.filter(p => p.stationId === scene).flatMap(p => p.words);
  const at = word => words.find(w => w.text === word).startSec;
  const lines = read(example).split("const VAPOR_POOL_LEASE_LINES = [\n")[1]
    .split("\n] as const;")[0].split("\n");
  // A substring lookup finds "specification" before Init and masks two definitions.
  assert.equal(poolLeaseFocus(narration, at("specification")), null);
  let previous = null;
  for (const name of ["Init", "AcquireLease", "Spec", "NoDoubleLease"]) {
    const start = lines.findIndex(line => line.includes('"' + name));
    assert.ok(start >= 0, name);
    let end = start + 1;
    while (end < lines.length && lines[end].trim() !== '"",') end++;
    const range = [start + 1, end];
    const change = at(name) - 0.2;
    assert.deepEqual(poolLeaseFocus(narration, change - 1 / narration.fps)?.range ?? null, previous);
    assert.deepEqual(poolLeaseFocus(narration, change)?.range, range, name);
    assert.deepEqual(poolLeaseFocus(narration, at(name))?.range, range, name);
    previous = range;
  }
});

test("retiming moves the highlight, and a word in another station cannot trigger it", () => {
  const narration = JSON.parse(read(generated));
  const phrases = narration.phrases.filter(p => p.stationId === scene);
  const trigger = phrases.flatMap(p => p.words).find(w => w.text === "Spec");
  const original = trigger.startSec;
  narration.phrases.unshift({ stationId: "hook", words: [{ text: "Spec", startSec: 1 }] });
  assert.equal(poolLeaseFocus(narration, 2), null);
  trigger.startSec += 0.25;
  assert.equal(poolLeaseFocus(narration, original)?.word, "AcquireLease");
  assert.equal(poolLeaseFocus(narration, trigger.startSec)?.word, "Spec");
});

test("moving a highlight blocks reviewed exports even when the transcript stays intact", t => {
  const cwd = fixture(t);
  const args = ["chunks", "tla101.pool.init", "--require-reviews", "--jsonl"];
  const before = run(cwd, args);
  assert.ok(before.includes("tla101.pool.init"));
  writeFileSync(join(cwd, focus), read(focus).replace("range: [7, 11]", "range: [4, 5]"));
  assert.deepEqual(pending(cwd).map(row => [row.id, row.status]), [["tla101.pool.acquire", "failed"]]);
  assert.equal(run(cwd, args, 1), "");
  writeFileSync(join(cwd, focus), read(focus).replace('tone: "accent"', 'tone: "warn"'));
  assert.equal(run(cwd, args), before);
});

test("each PoolLease claim links its caption, speech input, generated phrase, and on-screen example", () => {
  const { stations } = JSON.parse(read(script));
  const position = stations.findIndex(row => row.id === scene);
  const station = stations[position];
  assert.equal(station.id, scene);
  const phrases = JSON.parse(read(generated)).phrases;
  const rows = chunks(root).filter(row => row.scene === scene);
  assert.equal(new Set(rows.map(row => row.key)).size, rows.length);
  const indexes = phrases.flatMap((p, index) => p.stationId === scene ? [index] : []);
  assert.equal(indexes.length, station.cues.length);
  assert.equal(indexes.length, cueClaims.length);
  for (const [i, cue] of station.cues.entries()) {
    const phrase = phrases[indexes[i]];
    assert.equal(phrase.text, cue.display);
    assert.deepEqual(phrase.words.map(word => word.text), cue.display.split(/\s+/));
    const pointer = "/stations/" + position + "/cues/" + i;
    const caption = rows.find(row => row.pointer === pointer + "/display");
    assert.equal(caption.claim, cueClaims[i]);
    assert.equal(caption.text, cue.display);
    const claim = rows.filter(row => row.claim === caption.claim);
    assert.equal(claim.find(row => row.pointer === pointer + "/speak").text, cue.speak);
    assert.equal(claim.find(row => row.pointer === "/phrases/" + indexes[i] + "/text").text, phrase.text);
    assert.ok(claim.some(row => row.path === example));
    for (const row of claim) {
      assert.equal(row.status, "ok");
      assert.equal(row.assessment, "supported");
      assert.equal(row.fingerprint, caption.fingerprint);
    }
  }
});

test("coverage follows a moved caption even when the same words stay in speech", t => {
  const cwd = fixture(t);
  const registry = JSON.parse(read("cumulus.json"));
  const id = "tla101.pool.steps";
  const claim = registry.claims[id];
  const target = claim.targets.find(row => row.path === script && row.pointer.endsWith("/display"));
  const original = target.pointer;
  const data = JSON.parse(read(script));
  const station = data.stations.findIndex(row => row.id === scene);
  const cues = data.stations[station].cues;
  const cue = cues.find(row => row.display.includes(target.quote));
  assert.equal(cue.display, cue.speak);

  // Put both fields on one line. A line match would hide the missing caption.
  function compare(status) {
    writeFileSync(join(cwd, script), JSON.stringify(data));
    writeFileSync(join(cwd, "cumulus.json"), JSON.stringify(registry));
    const report = JSON.parse(run(cwd, ["coverage", "--against", root, "--fail-on-loss", "--json"], status));
    assert.deepEqual(report.unregistered, []);
    return report.gaps.map(({ previous, current, claims, ambiguous }) =>
      [previous.path, previous.pointer, current.path, current.pointer, claims, ambiguous]);
  }

  cue.pause_after += 0.2;
  assert.deepEqual(compare(0), []);
  claim.targets = claim.targets.filter(row => row !== target);
  assert.deepEqual(compare(1), [[script, original, script, original, [id], false]]);
  const moved = `/stations/${station}/cues/${cues.length}/display`;
  cues.push({ display: cue.display });
  cue.display = "Pause here.";
  assert.deepEqual(compare(1), [[script, original, script, moved, [id], true]]);
  claim.targets.push({ ...target, pointer: moved });
  assert.deepEqual(compare(0), [], "the new pointer covers the moved caption");
});

test("editing one field invalidates its own review while retiming preserves every key", t => {
  const cwd = fixture(t);
  const before = chunks(cwd);
  const data = JSON.parse(read(script));
  const position = data.stations.findIndex(row => row.id === scene);
  const station = data.stations[position];
  station.cues[0].pause_after += 0.2;
  const write = () => writeFileSync(join(cwd, script), JSON.stringify(data));
  write();
  run(cwd, ["check"]);
  const compact = chunks(cwd);
  assert.deepEqual(compact.map(row => row.key), before.map(row => row.key));
  for (const row of compact.filter(row => row.path === script)) {
    assert.equal(row.line, 1);
  }
  for (const [i, cue] of station.cues.entries()) {
    for (const field of ["display", "speak"]) {
      const pointer = "/stations/" + position + "/cues/" + i + "/" + field;
      const row = before.find(item => item.path === script && item.pointer === pointer);
      const saved = cue[field];
      cue[field] = "Correction: " + saved;
      write();
      assert.deepEqual(pending(cwd).map(r => r.id), [row.claim]);
      const changed = chunks(cwd).filter((item, i) => item.key !== before[i].key);
      assert.deepEqual(changed.map(item => item.pointer), [pointer]);
      cue[field] = saved;
    }
  }
  station.id = "another_scene";
  write();
  const rows = pending(cwd);
  assert.deepEqual(rows.filter(row => row.status === "failed").map(row => row.id), ["tla101.pool.scene"]);
  assert.equal(rows.filter(row => row.status === "review").length, station.cues.length);

  station.id = scene;
  [data.stations[position], data.stations[position + 1]] = [data.stations[position + 1], station];
  write();
  // Reordering removes the quoted text at the old pointers, so the registry needs repair.
  run(cwd, ["check"], 2);
});

// Read the script independently. A matching review fingerprint cannot tell
// us whether a generated word agrees with the caption it should display.
test("every registered phrase watches the ordered words of its cue", () => {
  const { claims } = JSON.parse(read("cumulus.json"));
  const episodes = new Map();
  for (const [id, { sources, targets = [] }] of Object.entries(claims)) {
    const passages = targets.filter(t => /^\/phrases\/\d+\/text$/.test(t.pointer));
    const lists = sources.filter(s => /^\/phrases\/\d+\/words$/.test(s.pointer));
    assert.equal(lists.length, passages.length, id);
    for (const { path, pointer } of passages) {
      const list = pointer.replace(/\/text$/, "/words");
      assert.deepEqual(lists.filter(s => s.path === path && s.pointer === list),
        [{ path, pointer: list, each: "/text" }], id + " " + list);
      if (!episodes.has(path)) {
        const { stations } = JSON.parse(read(join(dirname(path), "script.json")));
        const cues = stations.flatMap(s => s.cues.map(c => ({ ...c, station: s.id })));
        episodes.set(path, { narration: JSON.parse(read(path)), cues });
      }
      const index = Number(pointer.split("/")[2]);
      const { cues, narration } = episodes.get(path);
      const phrase = narration.phrases[index], cue = cues[index];
      assert.equal(phrase.stationId, cue.station, list);
      assert.equal(phrase.id, cue.id, list);
      assert.equal(phrase.text, cue.display, list);
      assert.deepEqual(phrase.words.map(w => w.text), cue.display.split(/\s+/), list);
      if (path === generated) {
        for (const word of phrase.words) {
          const frame = Math.round((word.startSec + word.endSec) / 2 * narration.fps);
          const time = timeAtFrame(frame, narration);
          assert.equal(captionAtTime(narration.phrases, time), phrase, list + " frame " + frame);
        }
      }
    }
  }
});

test("an inserted word or reordered pair reopens a cue even if the full caption stayed intact", t => {
  const cwd = fixture(t);
  const data = JSON.parse(read(generated));
  const phrase = data.phrases.find(p => p.stationId === scene && p.text.startsWith("AcquireLease"));
  const [first, second, ...rest] = phrase.words;
  for (const words of [[...phrase.words, first], [second, first, ...rest]]) {
    phrase.words = words;
    writeFileSync(join(cwd, generated), JSON.stringify(data));
    assert.deepEqual(pending(cwd).map(row => [row.id, row.status]), [["tla101.pool.acquire", "review"]]);
  }
});

test("retiming and adjacent captions preserve the index, but reassigning a phrase flags its cue", t => {
  const cwd = fixture(t);
  const data = JSON.parse(read(generated));
  const write = () => writeFileSync(join(cwd, generated), JSON.stringify(data));
  const keys = () => chunks(cwd).map(row => row.key);
  const before = keys();
  const first = data.phrases.findIndex(p => p.stationId === scene);
  data.phrases[first - 1].text += " Edited.";
  data.phrases[first].words[0].startSec += 0.01;
  write();
  run(cwd, ["check"]);
  assert.deepEqual(keys(), before);
  for (const [i, id] of cueClaims.entries()) {
    const phrase = data.phrases[first + i];
    const text = phrase.text;
    phrase.text = "Correction: " + text;
    write();
    assert.deepEqual(pending(cwd).map(row => row.id), [id]);
    const changed = chunks(cwd).filter((row, index) => row.key !== before[index]);
    assert.deepEqual(changed.map(row => row.pointer), ["/phrases/" + (first + i) + "/text"]);
    phrase.text = text;
    phrase.stationId = "another_scene";
    write();
    assert.deepEqual(pending(cwd).map(row => [row.id, row.status]), [[id, "failed"]]);
    phrase.stationId = scene;
  }
});

test("changes in the displayed code reach the matching cue", t => {
  const cwd = fixture(t);
  for (const [from, to, claim] of [
    ["vapor / specs / PoolLease.tla", "vapor / specs / Pool.tla", "model"],
    ["leases = {}", "leases = {old}", "init"],
    ["l.session = s", "l.session # s", "acquire"],
    ["actions or stuttering steps", "actions only", "steps"],
    ["\\\\A l1, l2", "\\\\E l1, l2", "unique"],
  ]) {
    writeFileSync(join(cwd, example), read(example).replace(from, to));
    assert.deepEqual(pending(cwd).map(row => row.id), ["tla101.pool." + claim]);
  }
});

test("a changed model reopens its passages without invalidating their text keys", t => {
  const cwd = fixture(t);
  const before = chunks(cwd);
  const source = read(model).replace("\\A l1, l2", "\\E l1, l2");
  writeFileSync(join(cwd, model), source.replaceAll("\n", "\r\n"));
  const after = chunks(cwd);
  assert.deepEqual(after.map(row => row.key), before.map(row => row.key));
  for (const row of after) {
    assert.equal(row.status, row.claim === "tla101.pool.unique" ? "review" : "ok");
  }
});

function cards(...args) {
  return JSON.parse(execFileSync(process.execPath, ["scripts/render-og.mjs", "--list", ...args], { cwd: root }));
}

test("the card generator uses the vlint URL for new and legacy filenames", () => {
  const pages = cards("--group=pages");
  assert.equal(pages.some(page => page.id === "vapor-ra"), false);
  const current = pages.find(page => page.id === "vapor-vlint");
  assert.equal(current.pathLabel, "vapor.town/vlint");
  assert.deepEqual(cards("--only=vapor-ra"), [{ ...current, id: "vapor-ra" }]);
});

test("the homepage uses the default license and the CLI uses Vapor’s abbreviation", t => {
  const cwd = fixture(t);
  // Capture both render calls without installing Remotion, starting Chrome, or running FFmpeg.
  for (const [name, source] of Object.entries({
    bundler: 'exports.bundle = () => "fixture";',
    renderer: `
      const { writeFileSync } = require("node:fs");
      exports.selectComposition = ({ id, inputProps }) => ({ id, inputProps });
      exports.renderStill = ({ output, composition, inputProps }) =>
        writeFileSync(output, JSON.stringify({ composition, inputProps }));
      exports.renderMedia = ({ outputLocation, composition, inputProps }) =>
        writeFileSync(outputLocation, JSON.stringify({ composition, inputProps }));
    `,
  })) {
    const dir = join(cwd, "node_modules/@remotion", name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.js"), source);
  }
  // An empty search path exercises the renderer's fallback to the original MP4.
  execFileSync(process.execPath, ["scripts/render-og.mjs", "--group=pages", "--only=vapor-default,vapor-cli"], {
    cwd, env: { ...process.env, PATH: join(cwd, "no-tools") },
  });
  const license = read("../vapor/LICENSE").match(/## Abbreviation\s+(\S+)/)[1];
  for (const id of ["vapor-default", "vapor-cli"]) {
    for (const ext of ["png", "mp4"]) {
      const label = id + "." + ext;
      const { composition, inputProps } = JSON.parse(readFileSync(join(cwd, "out/og", label), "utf8"));
      assert.equal(composition.id, "OgSeascape-1200x630", label);
      for (const props of [composition.inputProps, inputProps]) {
        assert.notEqual(props.variant, "backdrop", label);
        if (id === "vapor-default") assert.equal(props.footerRight, undefined, label);
        else assert.ok(props.footerRight?.endsWith(" · " + license), label);
      }
    }
  }
  const footers = chunks(root).filter(row => row.claim === "og.vapor.license");
  assert.deepEqual(footers.map(row => row.scene).sort(), ["vapor-cli", "vapor-default"]);
  for (const row of footers) assert.ok(row.text.includes(license));
});
