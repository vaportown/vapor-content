import { execFileSync } from "node:child_process";
import { mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";

const stamp = seconds => {
  const ms = Math.round(1000 * seconds);
  const pad = n => String(n).padStart(2, "0");
  return pad(Math.floor(ms / 3600000)) + ":" + pad(Math.floor(ms / 60000) % 60) + ":" +
    pad(Math.floor(ms / 1000) % 60) + "." + String(ms % 1000).padStart(3, "0");
};

export function subtitles({ cut, score, lines }) {
  const events = lines.map(line => ({
    start: line.startSec, end: line.endSec, text: line.words.map(w => w.text).join(" "),
  }));
  // A chord gets one cue. Successive solo tones each get their own cue.
  const groups = new Map();
  for (const tone of score.tones) {
    const key = stamp(tone.startSec);
    if (!groups.has(key)) groups.set(key, { start: tone.startSec, end: tone.endSec, hz: [] });
    groups.get(key).hz.push(tone.hz);
  }
  for (const { start, end, hz } of groups.values()) {
    events.push({ start, end, text: "[" + (hz.length > 1 ? "Chord, " : "Tone, ") + hz.join(", ") + " Hz]" });
  }
  events.sort((a, b) => a.start - b.start);
  return "WEBVTT\n\n" + events.map(({ start, end, text }, i) => {
    const until = Math.min(end, events[i + 1]?.start ?? cut.totalDurationSec);
    if (Math.round(until * 1000) <= Math.round(start * 1000)) throw new Error("Empty subtitle at " + stamp(start));
    const payload = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    return stamp(start) + " --> " + stamp(until) + "\n" + payload;
  }).join("\n\n") + "\n";
}

export function notes({ script, cut, sources }) {
  const parts = ["# " + script.title, "Sources reviewed on " + sources.reviewed + "."];
  const index = new Map(cut.phrases.map(p => [p.id, p]));
  for (const { id, startSec } of cut.stations) {
    parts.push("## " + stamp(startSec).slice(0, 8) + " " + sources.chapters[id]);
    for (const entry of sources.notes) {
      const cue = index.get(entry.cues[0]);
      if (cue.stationId !== id) continue;
      const links = entry.references.map(key => {
        const [title, url] = sources.references[key];
        return "[" + title + "](" + url + ")";
      });
      const kind = entry.kind[0].toUpperCase() + entry.kind.slice(1);
      parts.push(["**" + stamp(cue.startSec).slice(0, 8) + " · " + kind + "**", entry.text, ...links].join(" "));
    }
  }
  return [...parts, "## Credits", ...sources.credits].join("\n\n") + "\n";
}

export function chapterMetadata({ script, cut, sources }) {
  // Escape ffmetadata metacharacters, including line breaks in free text.
  const escape = text => text.replace(/\s+/g, " ").replace(/[\\;=#]/g, "\\$&");
  const data = [";FFMETADATA1", "title=" + escape(script.title),
    "comment=" + escape(sources.credits.join(" "))];
  for (const { id, startSec, endSec } of cut.stations) {
    data.push("[CHAPTER]", "TIMEBASE=1/1000", "START=" + Math.round(startSec * 1000),
      "END=" + Math.round(endSec * 1000), "title=" + escape(sources.chapters[id]));
  }
  return data.join("\n") + "\n";
}

// Stream copy both tracks. Stage each output on the destination filesystem,
// keeping the previous film intact if rendering or chapter muxing fails.
export function finishFilm(film, raw, destination) {
  const stem = destination.slice(0, -extname(destination).length);
  const dir = mkdtempSync(resolve(dirname(destination), "finish-"));
  const staged = resolve(dir, "film.mp4");
  const chapters = resolve(dir, "chapters.ffmeta");
  const transcript = resolve(dir, "captions.vtt");
  const sources = resolve(dir, "notes.md");
  try {
    writeFileSync(chapters, chapterMetadata(film));
    writeFileSync(transcript, subtitles(film));
    writeFileSync(sources, notes(film));
    execFileSync("ffmpeg", ["-v", "error", "-nostdin", "-i", raw, "-f", "ffmetadata", "-i", chapters,
      "-map", "0:v:0", "-map", "0:a:0", "-map_metadata", "1", "-map_chapters", "1",
      "-c", "copy", "-movflags", "+faststart", staged]);
    renameSync(transcript, stem + ".en.vtt");
    renameSync(sources, stem + ".notes.md");
    renameSync(staged, destination);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
