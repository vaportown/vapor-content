import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { digest, verifyPath } from "./archive.mjs";
import { stillsFor } from "./film-previews.mjs";

export const hash = bytes => createHash("sha256").update(bytes).digest("hex");

// Take filenames from the edit. Never accept an input path from a review
// page. Both audio hashes already belong to the generated manifests.
export async function reviewAssets(root, { cut, score, script, sources }, id) {
  const media = {
    ["public/audio/" + score.episode + "-narration.wav"]: cut.audioSha256,
    ["public/audio/" + score.episode + "-score.wav"]: score.scoreSha256,
  };
  const stem = "out/" + id;
  const paths = [stem + ".mp4", stem + ".en.vtt", stem + ".notes.md"];
  const cover = "out/stills/" + id + "-cover.png";
  if (existsSync(resolve(root, cover))) paths.push(cover);
  for (const names of stillsFor(cut, [], cut.totalFrames, script).values()) {
    for (const name of names) paths.push("out/stills/" + id + "-" + name + ".png");
  }
  for (const path of paths) media[path] = await digest(verifyPath(root, path));
  const edit = hash(JSON.stringify([id, cut, score, script, sources, media]));
  return { edit, media };
}

export function pageData(page) {
  const json = page.match(/<script type="application\/json" id="data">(.*?)<\/script>/s);
  return json ? JSON.parse(json[1]) : null;
}

// A first cut can have the same name and chapter count as a retake.
// Match the exact exported media and the recorded edit before indexing.
export async function verifyReview(root, film, id, approved) {
  const name = "out/" + id + ".review.html";
  const page = readFileSync(verifyPath(root, name), "utf8");
  const snapshot = pageData(page)?.edit;
  const { edit, media } = await reviewAssets(root, film, id);
  if (!snapshot || edit !== snapshot) {
    throw new Error("The review and the film differ. Run check-film --video --review again for " + id);
  }
  approved.set(name, hash(page));
  for (const [file, sha] of Object.entries(media)) approved.set(file, sha);
}
