import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { films, previews } from "../src/episodes/catalog.ts";
import { studyFps, studyLength, studies } from "../src/engine/studies/catalog.ts";
import { editClock } from "../src/engine/edit.ts";
import { studioPage } from "./studio-page.mjs";
import { readFilm } from "./film.mjs";
import { stillsFor } from "./film-previews.mjs";
import { archiveReview, verifyPath } from "./archive.mjs";
import { comparison, verifyComparison } from "./compare.mjs";
import { hash, pageData, verifyReview } from "./review-assets.mjs";

const project = resolve(import.meta.dirname, "..");
const out = resolve(project, "out");
const reel = previews.studies;
const catalogue = "VaporGraphics.html";
const details = {
  perplexity: {
    topic: "Machine learning", cue: "back", highlight: "Count the striped dot",
    prompt: "Two months on the chart. Eight days on the calendar. Which lab is", accent: "moving faster?",
    companion: ["Try the charts", films.perplexity + ".lab.html"],
  },
  "absolute-shtuka": {
    topic: "Number theory", cue: "search", highlight: "From eight hits to one",
    prompt: "Two teams take on abc in one week. Could we do calculus on", accent: "the integers?",
    companion: ["Try the sums", films["absolute-shtuka"] + ".lab.html"],
  },
  "sun-path": {
    topic: "Optics", cue: "ripples", highlight: "Watch the ripples",
    prompt: "The sun is round. Why does its reflection stretch", accent: "across the sea?",
    companion: ["Watch the sky", previews.atmosphere + ".mp4"],
  },
};
const gallery = ["armillary","glitter","jelly","sea-fan","night-tide"];
const escape = value => value.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;");
const time = t => Math.floor(t/60) + ":" + String(Math.floor(t%60)).padStart(2,"0");

// A named cue keeps the link on the right word after a new take.
// The archive carries each review's WAVs and chapter posters at their
// original relative paths. Only an explicit list of outputs can travel.
export function program(ids, { available, portable = false }) {
  if (!ids.length || new Set(ids).size !== ids.length) throw new Error("Choose at least one film, once each.");
  const files = new Set();
  const add = file => {
    files.add("out/" + file);
    return (portable ? "out/" : "") + file;
  };
  const link = (file, label) => '<a href="' + add(file) + '">' + escape(label) + '</a>';
  const articles = ids.map(id => {
    if (!Object.hasOwn(films, id)) throw new Error("Unknown film " + id);
    const stem = films[id];
    const { cut, script, sources } = readFilm(id, { audio: false });
    const { fps, totalFrames, stations } = cut;
    const title = escape(script.title);
    const info = details[id];
    const focus = info ? editClock(cut).cue(info.cue) : cut.phrases[0];
    const at = focus.clipStartSec;
    const highlight = info?.highlight ?? sources.chapters[focus.stationId];
    const duration = time(Math.round(totalFrames/fps));
    for (const names of stillsFor(cut, [], totalFrames, script).values()) {
      for (const name of names) add("stills/" + stem + "-" + name + ".png");
    }
    for (const part of ["narration", "score"]) files.add("public/audio/" + id + "-" + part + ".wav");
    for (const suffix of [".en.vtt", ".notes.md"]) add(stem + suffix);
    const review = add(stem + ".review.html");
    const movie = add(stem + ".mp4");
    const cover = add("stills/" + stem + "-cover.png");
    const companion = info?.companion;
    const extra = companion && available(companion[1]) ? link(companion[1],companion[0]) : "";
    const prompt = info ? escape(info.prompt) + ' <i>' + escape(info.accent) + '</i>' : title;
    return `<article aria-label="${title}">
      <a class="cover" href="${movie}"><img src="${cover}" alt="Play ${title}"></a>
      <div class="info"><span>${escape(info?.topic ?? "Film")}</span><span>${stations.length} chapters · ${duration}</span></div>
      <p>${prompt}</p>
      <nav aria-label="${title}">
        <a class="play" href="${movie}">Play film</a>
        <a href="${review}">Review</a>
        ${extra}
      </nav>
      <a class="highlight" href="${movie}#t=${at}"><span>${time(Math.round(at))}</span> ${escape(highlight)} ↗</a>
    </article>`;
  }).join("\n");

  const posters = gallery.map(id => "stills/" + reel + "-" + id + ".png");
  const strip = posters.every(available) && available(catalogue)
    ? '<a href="' + add(catalogue) + '" class="strip" aria-label="Browse the motion studies">' +
      posters.map(path => '<img src="' + add(path) + '" alt="">').join("") + '</a>' : "";
  const options = [[catalogue,"Graphics library"], [reel + ".mp4","Reel · " + time(Math.round(studyLength/studyFps))],
    [reel + "-armillary-cpp-macro.mp4","C++ close-up"]];
  if (ids.includes("absolute-shtuka")) {
    options.push([films["absolute-shtuka"] + "-armillary-compare.html","WebGL vs C++"]);
    if (!portable) options.push([films["absolute-shtuka"] + "-armillary-cpp.review.html","C++ film edit"]);
  }
  const links = options.filter(([file]) => available(file)).map(([file,label]) => link(file,label)).join("\n");
  const heading = studies.length + ' studies <i>in light</i>';
  const library = links ? `<section aria-label="Motion studies"><div class="more"><h2>${heading}</h2>
    <nav aria-label="Studies">${links}</nav></div>${strip}</section>` : "";
  const html = studioPage("film-index.html", {}, {
    FILMS: articles, LIBRARY: library, GALLERY: available(catalogue) ? link(catalogue,"Graphics library →") : "",
  });
  return { html, files: [...files] };
}

// Compare the activities with the same calculations and sources used to
// make the films. Both plain and illustrated chart editions are supported.
export async function verifyActivity(root, id, approved) {
  const name = "out/" + films[id] + ".lab.html";
  if (!["perplexity", "absolute-shtuka"].includes(id) || !existsSync(resolve(root,name))) return;
  const copy = readFileSync(verifyPath(root,name),"utf8");
  const illustrated = Boolean(pageData(copy)?.captures);
  const current = id === "perplexity"
    ? (await import("./perplexity.mjs")).labPage({ figures: illustrated })
    : (await import("./shtuka.mjs")).shtukaPage();
  if (copy !== current) {
    const command = id === "perplexity" ? "perplexity" + (illustrated ? " -- --figures" : "") : "shtuka";
    throw new Error("Refresh the companion with npm run " + command);
  }
  approved.set(name,hash(copy));
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { episode: { type: "string", multiple: true }, zip: { type: "boolean" } } });
  const ids = values.episode ?? [...new Set([...Object.keys(details), ...Object.keys(films)])];
  const available = file => existsSync(resolve(out, file));
  const index = program(ids, { available });
  for (const name of index.files) verifyPath(project,name);
  const approved = new Map();
  for (const id of ids) {
    await verifyReview(project, readFilm(id, { edition: films[id] }), films[id], approved);
    await verifyActivity(project, id, approved);
  }
  if (ids.includes("absolute-shtuka")) {
    const pair = comparison("absolute-shtuka", "armillary");
    const { episode, edition } = pair;
    if (available(edition + ".review.html")) {
      await verifyReview(project, readFilm(episode, { edition }), edition, approved);
    }
    if (available(pair.stem + ".html")) verifyComparison(project, pair, approved);
  }
  const dir = mkdtempSync(resolve(out,".index-"));
  try {
    const file = resolve(dir, "VaporFilms.html");
    writeFileSync(file, index.html);
    if (values.zip) {
      const pack = program(ids, { available, portable: true });
      const zip = await archiveReview(project, pack, approved);
      console.log("[films]", pack.files.length, "media and review files in", zip);
    }
    renameSync(file, resolve(out,"VaporFilms.html"));
    console.log("[films]", ids.join(", "), "in out/VaporFilms.html");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
