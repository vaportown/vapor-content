// Run on Node 24 without npm packages. CI reads the recorded edit without
// downloading a model, mounting a composition, or needing private audio files.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { CAPTION, captionLines, editClock } from "../src/engine/edit.ts";
import { planStrikes } from "../src/engine/strikes.ts";
import { planShore } from "../src/engine/shore.ts";
import { planTones } from "../src/engine/sound.ts";
import { reviewStory } from "./editorial.mjs";
import { filmPrint } from "./film-print.mjs";

const sha = content => createHash("sha256").update(content).digest("hex");
const plain = text => text.replace(/\s+/g, " ").trim();
const required = (ok, message) => {
  if (!ok) throw new Error(message);
};

// Retakes, new pauses, and manual line wraps can leave reviewed words intact.
export function storyDigest(script) {
  const lines = script.stations.flatMap(station => station.cues.map(cue =>
    [station.id, cue.id, cue.display, cue.speak ?? cue.display].map(plain)));
  return sha(JSON.stringify(lines));
}

export function checkSources(script, sources) {
  const digest = storyDigest(script);
  required(sources.storySha256 === digest,
    "Review the changed script against sources.json. The new story digest is " + digest);
  required(/^\d{4}-\d\d-\d\d$/.test(sources.reviewed) &&
    Number.isFinite(Date.parse(sources.reviewed)), "Supply the review date in sources.json.");
  const ids = script.stations.flatMap(s => s.cues.map(c => c.id));
  const kinds = ["record", "report", "model", "example", "question", "caution", "hypothesis"];
  let position = 0;
  for (const note of sources.notes) {
    required(kinds.includes(note.kind) && note.cues.length && note.text.trim(), "Invalid source note.");
    required(note.references.length || ["example", "question", "hypothesis"].includes(note.kind),
      "Cite a source for " + note.cues[0]);
    for (const key of note.references) {
      const [title, url] = sources.references[key] ?? [];
      required(title?.trim() && URL.canParse(url) && new URL(url).protocol === "https:",
        "Missing or invalid reference " + key);
    }
    for (const id of note.cues) {
      required(ids[position++] === id, "Source notes must cover cues once in order. Check " + id);
    }
  }
  required(position === ids.length, "Missing source note for " + ids[position]);
  for (const station of script.stations) {
    required(sources.chapters[station.id]?.trim(), "Missing chapter title for " + station.id);
  }
  required(sources.credits?.every(line => line.trim()) && sources.credits.length, "Credit the production assets.");
}

// Check both the semantic edit and its frame clock. Times in the manifest
// round to milliseconds, while the recording keeps individual samples.
export function checkCut({ script, cut, soundtrack, score, sources }) {
  checkSources(script, sources);
  const { cue } = editClock(cut);
  const { fps, totalFrames, totalDurationSec, phrases, stations } = cut;
  required(Number.isSafeInteger(fps) && fps > 0 && fps === (script.fps ?? 30) &&
    Number.isSafeInteger(totalFrames) && totalFrames > 0 &&
    (totalFrames - 1) / fps < totalDurationSec && totalFrames / fps + .0005 >= totalDurationSec,
    "The narration frame count does not fit its duration.");
  required(stations.length === script.stations.length && new Set(stations.map(s => s.id)).size === stations.length,
    "Missing or duplicate station.");
  let index = 0;
  let last = 0;
  for (const [i, station] of stations.entries()) {
    const { id, startSec, endSec } = station;
    const authored = script.stations[i];
    required(id === authored.id && startSec === last && endSec > startSec && authored.cues.length,
      "Broken station boundary at " + id);
    let pointer = startSec;
    for (const line of authored.cues) {
      const p = phrases[index++];
      required(p?.stationId === id && line.id === p.id && line.display === p.text &&
        p.words.length && p.words.map(w => w.text).join(" ") === plain(line.display),
        "Caption or cue mismatch at " + line.id);
      required(pointer <= p.clipStartSec && p.clipStartSec <= p.startSec &&
        p.startSec === p.words[0].startSec && p.endSec === p.words.at(-1).endSec &&
        p.endSec <= p.clipEndSec && p.clipEndSec <= endSec, "Recording outside its cue at " + p.id);
      pointer = p.startSec;
      for (const word of p.words) {
        required(word.startSec >= pointer && word.endSec > word.startSec, "Invalid word time at " + p.id);
        pointer = word.endSec;
      }
      pointer = p.clipEndSec;
    }
    const { preview } = authored;
    if (preview) {
      const anchor = cue(preview.cue);
      const point = Math.round((anchor.startSec + preview.offset) * fps) / fps;
      required(Number.isFinite(preview.offset) && anchor.stationId === id && point >= startSec && point < endSec,
        "Preview outside station " + id);
    }
    last = endSec;
  }
  required(last === totalDurationSec && index === phrases.length, "Unaccounted time or narration.");
  required(script.episode === score.episode && soundtrack.episode === score.episode &&
    score.fps === fps && score.totalFrames === totalFrames && score.durationSec === totalDurationSec &&
    score.sampleRate === 48000 && score.frameEnergy.length === totalFrames &&
    score.frameEnergy.every(n => Number.isFinite(n) && n >= 0 && n <= 1),
    "The picture and score clocks disagree.");
  required(isDeepStrictEqual(planTones(cut, soundtrack.examples ?? []), score.tones),
    "The listening examples have moved. Score the episode again.");
  const strikes = soundtrack.strikes ? planStrikes(cut, soundtrack.strikes) : undefined;
  required(isDeepStrictEqual(strikes, score.strikes) &&
    !strikes?.some(s => score.tones.some(t => t.startSec < s.end && t.endSec > s.start)),
    "Align each strike with its word and keep listening examples silent.");
  const shore = soundtrack.shore ? planShore(cut, soundtrack.shore) : undefined;
  required(isDeepStrictEqual(shore, score.shore) &&
    (!shore || score.tones.every(t => t.startSec >= shore.end || t.endSec <= shore.start)),
    "Align the shore interval with its crests and leave listening examples silent.");
  const lines = captionLines(phrases);
  const warnings = [];
  for (const [i, line] of lines.entries()) {
    const text = line.words.map(w => w.text).join(" ");
    const duration = line.endSec - line.startSec;
    required(duration > 0 && line.startSec >= (lines[i - 1]?.endSec ?? 0) && text.length <= CAPTION.limit,
      "Split or retime this caption at " + line.startSec + "s | " + text);
    if (duration < .8 || text.length > CAPTION.charsPerSecond * duration) {
      warnings.push("Review caption speed at " + line.startSec + "s | " + text);
    }
  }
  const story = reviewStory(cut, sources);
  return { lines, warnings, beats: story.beats, prompts: story.warnings };
}

export function readFilm(episode, { audio = true, root = resolve(import.meta.dirname, ".."), edition } = {}) {
  required(/^[a-z0-9][a-z0-9-]*$/.test(episode ?? ""), "Supply --episode=<id>.");
  const dir = resolve(root, "src/episodes", episode);
  const read = name => readFileSync(resolve(dir, name + ".json"));
  const script = read("script");
  const narration = read("narration.generated");
  const soundtrack = read("soundtrack");
  const cut = JSON.parse(narration);
  const score = JSON.parse(read("score.generated"));
  required(cut.scriptSha256 === sha(script), "Script changed. Run npm run narrate again.");
  required(sha(narration) === score.narrationSha256 && sha(soundtrack) === score.soundtrackSha256,
    "Narration or soundtrack changed. Run npm run score again.");
  required(score.episode === episode && cut.audioFile === "audio/" + episode + "-narration.wav" &&
    score.audioFile === "audio/" + episode + "-mix.wav", "Incorrect episode or audio path.");
  const film = { script: JSON.parse(script), sources: JSON.parse(read("sources")), cut,
    soundtrack: JSON.parse(soundtrack), score };
  const credits = film.sources.editionCredits;
  if (edition && credits && Object.hasOwn(credits, edition)) {
    film.sources.credits.push(credits[edition]);
  }
  const review = checkCut(film);
  if (audio) {
    for (const [part, hash] of [
      ["narration", cut.audioSha256], ["score", score.scoreSha256], ["mix", score.audioSha256],
    ]) {
      const file = episode + "-" + part + ".wav";
      required(sha(readFileSync(resolve(root, "public/audio", file))) === hash,
        "Stale " + file + ". Regenerate the recording and score.");
    }
  }
  return { ...film, ...review, print: filmPrint(episode, cut) };
}
