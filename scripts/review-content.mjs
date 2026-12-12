import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const script = "src/episodes/tla101/script.json";
const generated = "src/episodes/tla101/narration.generated.json";
const scene = "vapor_spec";
const model = "../vapor/specs/PoolLease.tla";

function read(path) {
  return readFileSync(join(root, path), "utf8");
}

function run(cwd, args, code = 0) {
  const result = spawnSync("cumulus", [...args, "--repo", "vapor=../vapor"], { cwd, encoding: "utf8" });
  if (result.error) throw result.error;
  assert.equal(result.status, code, result.stderr || result.stdout);
  return result.stdout;
}

// Keep both checkouts untouched when replaying a breaking edit.
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "cumulus-video-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cwd = join(dir, "content");
  for (const path of [
    "cumulus.json", "cumulus.reviews.json", "README.md", script, generated,
    "src/episodes/tla101/Tla101Spatial.tsx", "src/og/OgSeascapeBanner.tsx",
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

test("each claim links its caption, speech input, generated phrase, and on-screen example", () => {
  const { stations } = JSON.parse(read(script));
  const position = stations.findIndex(row => row.id === scene);
  const station = stations[position];
  assert.equal(station.id, scene);
  const phrases = JSON.parse(read(generated)).phrases;
  const rows = chunks(root).filter(row => row.scene === scene);
  assert.equal(new Set(rows.map(row => row.key)).size, rows.length);
  const indexes = phrases.flatMap((p, index) => p.stationId === scene ? [index] : []);
  assert.equal(indexes.length, station.cues.length);
  for (const [i, cue] of station.cues.entries()) {
    const phrase = phrases[indexes[i]];
    assert.equal(phrase.text, cue.display);
    assert.deepEqual(phrase.words.map(word => word.text), cue.display.split(/\s+/));
    const pointer = "/stations/" + position + "/cues/" + i;
    const caption = rows.find(row => row.pointer === pointer + "/display");
    assert.equal(caption.text, cue.display);
    const claim = rows.filter(row => row.claim === caption.claim);
    assert.equal(claim.find(row => row.pointer === pointer + "/speak").text, cue.speak);
    assert.equal(claim.find(row => row.pointer === "/phrases/" + indexes[i] + "/text").text, phrase.text);
    assert.ok(claim.some(row => row.path.endsWith("/Tla101Spatial.tsx")));
    for (const row of claim) {
      assert.equal(row.status, "ok");
      assert.equal(row.assessment, "supported");
      assert.equal(row.fingerprint, caption.fingerprint);
    }
  }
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
  assert.deepEqual(chunks(cwd).map(row => row.key), before.map(row => row.key));
  for (const [i, cue] of station.cues.entries()) {
    for (const field of ["display", "speak"]) {
      const pointer = "/stations/" + position + "/cues/" + i + "/" + field;
      const row = before.find(item => item.pointer === pointer);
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
});

test("the generated caption and example can drift independently from the script", t => {
  const cwd = fixture(t);
  const data = JSON.parse(read(generated));
  const example = "src/episodes/tla101/Tla101Spatial.tsx";
  const phrase = data.phrases.find(p => p.stationId === scene && p.text.startsWith("Init "));
  phrase.text = "Correction: " + phrase.text;
  writeFileSync(join(cwd, generated), JSON.stringify(data));
  assert.deepEqual(pending(cwd).map(row => row.id), ["tla101.pool.init"]);
  writeFileSync(join(cwd, generated), read(generated));
  writeFileSync(join(cwd, example), read(example).replace("leases = {}", "leases = {old}"));
  assert.deepEqual(pending(cwd).map(row => row.id), ["tla101.pool.init"]);
});

test("an editorial note stays quiet and a changed initial token flags only Init", t => {
  const cwd = fixture(t);
  const file = join(cwd, model);
  const lines = read(model).split("\n");
  const index = lines.findIndex(line => line.trim() === "/\\ next_token = 1");
  assert.notEqual(index, -1);
  lines[index] = "        /\\ next_token = 1  ";
  writeFileSync(file, "\\* Editorial note\r\n" + lines.join("\r\n"));
  run(cwd, ["check"]);
  // The previous expression can survive in a migration note.
  lines[index] = "    \\* /\\ next_token = 1\n    /\\ next_token = 2";
  writeFileSync(file, lines.join("\n"));
  assert.deepEqual(pending(cwd).map(row => row.id), ["tla101.pool.init"]);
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
  const pages = cards("--group=pages");
  const license = read("../vapor/LICENSE").match(/## Abbreviation\s+(\S+)/)[1];
  assert.equal(pages.find(p => p.id === "vapor-default").footerRight, undefined);
  assert.ok(read("src/og/OgSeascapeBanner.tsx").includes("footerRight: z.string().default(HOMEPAGE_FOOTER)"));
  assert.ok(pages.find(p => p.id === "vapor-cli").footerRight.endsWith(" · " + license));
  const cwd = fixture(t);
  writeFileSync(join(cwd, "../vapor/LICENSE"), read("../vapor/LICENSE").replace(license, "other-license"));
  assert.deepEqual(pending(cwd).map(row => row.id), ["og.vapor.license"]);
});
