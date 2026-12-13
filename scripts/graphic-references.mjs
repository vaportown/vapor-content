import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { cppReferences, cppSource } from "./cpp-references.mjs";

// Store an index of paths and titles. A film author follows a link to inspect the source,
// preview, credits, and license before adapting a technique.
const studies = "gokayfem/glsl-studies";
const skills = "gokayfem/shader-skills";
const cloud = "lovisdotio/cloud-lab";
const revisions = {
  [studies]: "1dd7db63d48a661fd8d94471dfb5574ec6803c52",
  [skills]: "c6b9cbd0deab5a3ccc1bdc62285e6c07d9669e60",
  [cloud]: "f248776f42401642afb877dee238faee870b957b",
};
const github = repo => "https://github.com/" + repo;
const root = repo => github(repo) + "/tree/" + revisions[repo];
const file = (repo, path) => github(repo) + "/blob/" + revisions[repo] + "/" + path;
const raw = (repo, path) => "https://raw.githubusercontent.com/" + repo + "/" + revisions[repo] + "/" + path;
const release = github(studies) + "/releases/download/showcase-previews-v1/";
const guideRoot = "skills/shader-art-coding/";
const index = new URL("./graphic-paths.json", import.meta.url);

export const referenceSources = {
  studies: {
    name: "GLSL Studies", source: root(studies), author: "Gökay Aydoğan",
    license: file(studies, "LICENSE"), credits: file(studies, "credit.md"),
    notices: file(studies, "THIRD_PARTY_NOTICES.md"),
  },
  skills: { name: "Shader Skills", source: root(skills), author: "gokayfem", license: file(skills, "LICENSE") },
  cloud: { name: "Cloud Lab", source: root(cloud), author: "lovisdotio" },
  cpp: cppSource,
};

function label(stem) {
  const words = stem.replace(/^\d+_/, "").replace(/[_-]/g, " ")
    .replace(/^formula code couples /, "formulas and code for ")
    .replace(/\b(crt|emp|jfa|lod|oled|pcb|rgb|sdf|vfd)\b/g, s => s.toUpperCase())
    .replace(/\b(2d|3d)\b/g, s => s.toUpperCase());
  return words[0].toUpperCase() + words.slice(1);
}

function reference(path) {
  const stem = path.split("/").at(-1).split(".")[0];
  if (path.startsWith(guideRoot)) {
    const id = "shader-art-coding" + (stem === "SKILL" ? "" : "/" + stem);
    const title = stem === "SKILL" ? "Shader art coding" : label(stem);
    return { id, title, category: "shader-skills", kind: "guide", source: file(skills, path) };
  }
  if (path.startsWith("showcases/")) {
    // Keep function spelling and the overload number searchable.
    const fn = stem.match(/^fn-(\d+)-(.+)$/);
    const title = fn ? fn[2] + " · " + fn[1] :
      label(stem.replace(/^(example|pass|world)-/, "")) + (stem.startsWith("pass-") ? " · multipass" : "");
    return {
      id: path.slice(0, -5), title,
      category: path.split("/")[1], kind: "showcase", source: file(studies, path),
      preview: release + stem + ".webp",
    };
  }
  const category = path.split("/")[0];
  const id = category + "/" + stem;
  return {
    id, title: label(stem), category, kind: "study", source: file(studies, path),
    preview: raw(studies, "previews/" + id + ".jpg"),
  };
}

// Refresh after editing revisions with node scripts/graphic-references.mjs <dir>.
// Save GitHub's recursive trees as glsl.tree.json, skills.tree.json, and
// cloud.tree.json in <dir>, plus the pinned glsl-studies-README.md.
function collect(dir) {
  const read = name => readFileSync(join(dir, name), "utf8");
  function tree(name, repo, required) {
    const data = JSON.parse(read(name + ".tree.json"));
    if (data.truncated !== false || data.sha !== revisions[repo]) throw new Error("Wrong or incomplete tree for " + repo);
    const blobs = new Map(data.tree.filter(t => t.type === "blob").map(t => [t.path, t.sha]));
    for (const path of required) if (!blobs.has(path)) throw new Error("Missing " + repo + "/" + path);
    return blobs;
  }
  const shaders = tree("glsl", studies, ["LICENSE", "credit.md", "THIRD_PARTY_NOTICES.md"]);
  const guides = tree("skills", skills, ["LICENSE", guideRoot + "SKILL.md"]);
  tree("cloud", cloud, ["README.md", "preview.jpg"]);
  const readme = read("glsl-studies-README.md");
  const hash = createHash("sha1").update("blob " + Buffer.byteLength(readme) + "\0" + readme).digest("hex");
  if (hash !== shaders.get("README.md")) throw new Error("Use the README at " + revisions[studies]);

  // Follow the gallery. Some studies use animated/ instead of lib/.
  // A multipass buffer with its own GLSL file shares its parent's preview.
  const paths = [];
  for (const [, path] of readme.matchAll(/\]\(([a-z_]+\/(?:animated|lib)\/\d+_[a-z0-9_]+\.glsl)\)/g)) {
    if (!shaders.has(path) || !shaders.has("previews/" + reference(path).id + ".jpg")) {
      throw new Error("Missing shader or preview for " + path);
    }
    paths.push(path);
  }
  for (const [, path, preview] of readme.matchAll(/<a href="(showcases\/[\w-]+\/[\w-]+\.glsl)"><img src="([^"]+)"/g)) {
    if (!shaders.has(path) || reference(path).preview !== preview) throw new Error("Check preview for " + path);
    paths.push(path);
  }
  if (paths.length !== 1000 || new Set(paths).size !== paths.length) throw new Error("Review the GLSL Studies counts.");
  for (const path of guides.keys()) {
    if (path.startsWith(guideRoot) && /^(SKILL|references\/[a-z0-9-]+)\.md$/.test(path.slice(guideRoot.length))) {
      paths.push(path);
    }
  }
  return paths.sort();
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2]) throw new Error("Pass the directory with the GitHub trees and README.");
  writeFileSync(index, JSON.stringify(collect(process.argv[2]), null, 2) + "\n");
}

export const references = [
  ...JSON.parse(readFileSync(index, "utf8")).map(reference),
  {
    id: "cloud-lab", title: "Cloud Lab", category: "volumes", kind: "lab",
    source: root(cloud), preview: raw(cloud, "preview.jpg"),
  },
  ...cppReferences,
];
