import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { constants, copyFileSync, createReadStream, mkdirSync, mkdtempSync,
  realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const asset = /^(?:out\/(?:[\w-]+(?:\.mp4|\.en\.vtt|\.notes\.md|(?:\.review|\.lab)?\.html)|stills\/[\w-]+\.png)|public\/audio\/[\w-]+-(?:score|narration)\.wav)$/;

export function verifyPath(root, name) {
  if (!asset.test(name)) throw new Error("Unexpected review path " + name);
  const path = resolve(root, name);
  if (realpathSync(path) !== path || !statSync(path).isFile() || !statSync(path).size) {
    throw new Error("Expected a local, nonempty review file at " + name);
  }
  return path;
}

export async function digest(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}

// Snapshot named outputs before hashing them. No recursive directory
// walks, model files, voice references, or private take caches.
export async function archiveReview(root, { files, html }, approved = new Map()) {
  if (!files.length || files.length !== new Set(files).size) throw new Error("Choose distinct assets.");
  const tmp = mkdtempSync(resolve(root, "out/.pack-"));
  const name = "VaporFilmReview.zip", archive = resolve(tmp, name);
  const options = { cwd: tmp, env: { PATH: process.env.PATH, COPYFILE_DISABLE: "1" }, encoding: "utf8" };
  try {
    const entries = ["VaporFilms.html", ...files];
    writeFileSync(resolve(tmp, entries[0]), html);
    for (const file of files) {
      const src = verifyPath(root, file), dest = resolve(tmp, file);
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(src, dest, constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL);
    }
    const sums = [];
    for (const file of entries) {
      const hash = await digest(resolve(tmp, file));
      if (approved.has(file) && approved.get(file) !== hash) {
        throw new Error("File changed while assembling the review set. Check " + file);
      }
      sums.push(hash + "  " + file);
    }
    writeFileSync(resolve(tmp,"SHA256SUMS"), sums.join("\n") + "\n");
    entries.push("SHA256SUMS");
    execFileSync("zip", ["-q", "-X", "-1", "-n", ".mp4:.png", name, ...entries], options);
    execFileSync("unzip", ["-tq", name], options);
    const paths = execFileSync("unzip", ["-Z1", name], options).trim().split("\n");
    if (paths.length !== entries.length || paths.some((p,i) => p !== entries[i])) {
      throw new Error("Unexpected file in review archive.");
    }
    const dest = resolve(root, "out", name);
    renameSync(archive, dest);
    return dest;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
