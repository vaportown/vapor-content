import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const revision = "839fc738a85513fc7bd14fb36076029e3d6ac89f";
const repo = "petergpt/cpp-3d-styles";
const tree = "https://github.com/" + repo + "/tree/" + revision;
const file = path => "https://github.com/" + repo + "/blob/" + revision + "/" + path;
const preview = path => "https://raw.githubusercontent.com/" + repo + "/" + revision + "/" + path;
const skill = "skills/code-to-video-cpp/";
const library = skill + "library/";
const index = new URL("./cpp-paths.json", import.meta.url);

export const cppSource = {
  name: "C++ 3D Styles", author: "petergpt and contributors", source: tree,
  skill: file(skill + "SKILL.md"), example: file("examples/wet-enamel/README.md"),
  license: file("LICENSE"), notices: file("films/README.md#licence"),
};

function reference([id, title, variant, folder, family, collection, short]) {
  if (id.startsWith("films/")) {
    const series = id.startsWith("films/night-shift/");
    return {
      id, title, kind: "film", category: series ? "night-shift" : "cinema",
      tags: "cpp", source: file(id + "/README.md"),
      ...(series ? { preview: preview(id + "/frame.jpg") } : {}),
    };
  }
  const number = id.slice(4);
  return {
    id, title, kind: "cpp", category: family.toLowerCase(), variant,
    tags: [collection, short, variant].filter(Boolean).join(" "),
    source: file(library + "recipes/" + number + ".json"),
    code: tree + "/" + library + "source/" + folder,
    preview: preview(library + "stills/" + number + ".webp"),
  };
}

// Run node scripts/cpp-references.mjs <dir> after updating the pin.
// Use the recursive GitHub tree, library index, and two film lists.
// Only this maintenance command needs SQLite. Never run upstream scripts.
async function collect(dir) {
  const data = JSON.parse(readFileSync(join(dir, "tree.json"), "utf8"));
  if (data.sha !== revision || data.truncated !== false) throw new Error("Use the full tree at " + revision);
  const paths = new Map(data.tree.map(entry => [entry.path, entry]));
  function blob(path) {
    const entry = paths.get(path);
    if (entry?.type !== "blob" || !entry.size) throw new Error("Missing file " + path);
    return entry.sha;
  }
  function verify(local, upstream) {
    const bytes = readFileSync(local);
    const hash = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
    if (hash !== blob(upstream)) throw new Error("Check " + upstream + " at " + revision);
    return bytes;
  }
  verify(new URL("./cpp-styles.LICENSE", import.meta.url), "LICENSE");
  blob(skill + "SKILL.md");
  blob("examples/wet-enamel/README.md");
  const films = verify(join(dir, "films.md"), "films/README.md").toString();
  const shorts = verify(join(dir, "night-shift.md"), "films/night-shift/README.md").toString();
  const dbPath = join(dir, "index.sqlite");
  verify(dbPath, library + "index.sqlite");

  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const rows = [];
  try {
    db.exec("PRAGMA trusted_schema=OFF");
    // The published number selects a recipe. The variant selects a C++
    // directory, which some sets of four share. Their orders differ.
    const styles = db.prepare("SELECT n, id, name, family, collection, title FROM look ORDER BY n");
    for (const { n, id, name, family, collection, title } of styles.all()) {
      if (n !== rows.length + 1 || !/^\d{2,3}[a-d]$/.test(id)) throw new Error("Check style number " + n);
      const source = library + "source/";
      const folder = paths.has(source + id) ? id : id.slice(0, -1);
      if (paths.get(source + folder)?.type !== "tree") throw new Error("Missing C++ source for " + id);
      blob(library + "recipes/" + n + ".json");
      blob(library + "stills/" + n + ".webp");
      const row = ["cpp/" + n, name, id, folder, family, collection];
      if (title !== name) row.push(title);
      rows.push(row);
    }
  } finally {
    db.close();
  }
  if (rows.length !== 630) throw new Error("Review the C++ style count.");
  for (const [, title, folder] of shorts.matchAll(/\*\*\[\d+ · ([^\]]+)\]\((film\d+)\/README\.md\)\*\*/g)) {
    const id = "films/night-shift/" + folder;
    blob(id + "/README.md");
    blob(id + "/frame.jpg");
    rows.push([id, title]);
  }
  for (const [, title, folder] of films.matchAll(/^\| \[([^\]]+)\]\(([a-z-]+)\/README\.md\) \|/gm)) {
    blob("films/" + folder + "/README.md");
    rows.push(["films/" + folder, title]);
  }
  if (rows.length !== 645 || new Set(rows.map(row => row[0])).size !== 645) throw new Error("Review the film list.");
  return rows;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2]) throw new Error("Pass the directory containing the C++ reference metadata.");
  const rows = await collect(process.argv[2]);
  writeFileSync(index, "[\n" + rows.map(row => "  " + JSON.stringify(row)).join(",\n") + "\n]\n");
}

export const cppReferences = JSON.parse(readFileSync(index, "utf8")).map(reference);
