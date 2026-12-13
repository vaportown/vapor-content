import assert from "node:assert/strict";
import { test } from "node:test";
import { referenceSources, references } from "./graphic-references.mjs";

const { studies, skills, cloud, cpp } = referenceSources;
const byKind = Object.groupBy(references, row => row.kind);
const byId = new Map(references.map(row => [row.id, row]));
const blob = repo => repo.source.replace("/tree/", "/blob/") + "/";
const raw = repo => repo.source.replace("github.com", "raw.githubusercontent.com").replace("/tree/", "/") + "/";

test("the index covers the upstream collections, shader guides, and Cloud Lab", () => {
  assert.equal(byKind.study.length, 653);
  assert.equal(new Set(byKind.study.map(r => r.category)).size, 44);
  assert.equal(byKind.showcase.length, 347);
  assert.equal(byKind.guide.length, 22);
  assert.equal(byKind.lab.length, 1);
  assert.equal(byKind.cpp.length, 630);
  assert.equal(byKind.film.length, 15);
  assert.equal(byId.size, references.length);
  assert.equal(new Set(references.map(r => r.source)).size, references.length);
  for (const { id, title, category } of references) {
    assert.match(id, /^[\w-]+(?:\/[\w-]+)*$/);
    assert.match(category, /^[a-z0-9_-]+$/);
    assert.ok(title.trim());
  }
});

test("study IDs point to the chosen shader variant and its pinned JPEG", () => {
  const animated = byKind.study.filter(row => row.source.includes("/animated/"));
  assert.equal(animated.length, 97);
  for (const { source, id, category, preview } of byKind.study) {
    const [folder, name] = id.split("/");
    assert.equal(folder, category);
    const variant = source.includes("/animated/") ? "animated" : "lib";
    assert.equal(source, blob(studies) + folder + "/" + variant + "/" + name + ".glsl");
    assert.equal(preview, raw(studies) + "previews/" + id + ".jpg");
  }
  assert.match(byId.get("volumes/01_backlit_cumulus").source, /\/animated\//);
  assert.match(byId.get("volumes/41_sparse_fog_sun_shaft").source, /\/lib\//);
});

test("each gallery entry links to one shader and one release animation", () => {
  assert.equal(new Set(byKind.showcase.map(r => r.preview)).size, 347);
  for (const { id, category, source, preview } of byKind.showcase) {
    assert.equal(source, blob(studies) + id + ".glsl");
    assert.equal(category, id.split("/")[1]);
    const release = "https://github.com/gokayfem/glsl-studies/releases/download/showcase-previews-v1/";
    assert.equal(preview, release + id.split("/")[2] + ".webp");
  }
  assert.ok(byId.has("showcases/sdf2d/fn-121-jfaStep2D"));
  assert.ok(!byId.has("showcases/sdf2d/fn-121-jfaStep2D-buffer-a"));
});

test("guides, source credits, and the lab preview follow their own repository pins", () => {
  for (const repo of [skills, studies, cloud, cpp]) {
    assert.match(repo.source, /^https:\/\/github\.com\/[\w-]+\/[\w-]+\/tree\/[a-f0-9]{40}$/);
  }
  assert.equal(studies.license, blob(studies) + "LICENSE");
  assert.equal(studies.notices, blob(studies) + "THIRD_PARTY_NOTICES.md");
  assert.equal(studies.credits, blob(studies) + "credit.md");
  assert.equal(skills.license, blob(skills) + "LICENSE");
  for (const { id, source, preview } of byKind.guide) {
    const name = id.split("/")[1];
    const path = name ? "references/" + name + ".md" : "SKILL.md";
    assert.equal(source, blob(skills) + "skills/shader-art-coding/" + path);
    assert.equal(preview, undefined);
  }
  assert.ok(byId.has("shader-art-coding/water-quality"));
  assert.equal(byId.get("cloud-lab").source, cloud.source);
  assert.equal(byId.get("cloud-lab").preview, raw(cloud) + "preview.jpg");
});

test("the style number selects a recipe and frame, while the variant selects C++ code", () => {
  const library = "skills/code-to-video-cpp/library/";
  assert.equal(new Set(byKind.cpp.map(r => r.variant)).size, 630);
  assert.equal(new Set(byKind.cpp.map(r => r.code)).size, 255);
  for (const [offset, row] of byKind.cpp.entries()) {
    const n = offset + 1;
    assert.equal(row.id, "cpp/" + n);
    assert.match(row.variant, /^\d{2,3}[a-d]$/);
    assert.equal(row.source, blob(cpp) + library + "recipes/" + n + ".json");
    assert.equal(row.preview, raw(cpp) + library + "stills/" + n + ".webp");
    const folder = n <= 500 ? row.variant.slice(0, -1) : row.variant;
    assert.equal(row.code, cpp.source + "/" + library + "source/" + folder);
  }
  assert.equal(byId.get("cpp/113").variant, "67a");
  assert.equal(byId.get("cpp/503").variant, "126c");
});

test("C++ films preserve the original programme numbers and link only to committed frames", () => {
  assert.equal(cpp.license, blob(cpp) + "LICENSE");
  assert.equal(cpp.notices, blob(cpp) + "films/README.md#licence");
  assert.equal(cpp.skill, blob(cpp) + "skills/code-to-video-cpp/SKILL.md");
  assert.equal(cpp.example, blob(cpp) + "examples/wet-enamel/README.md");
  assert.equal(byKind.film.filter(row => row.preview).length, 13);
  assert.ok(byId.has("films/night-shift/film21"));
  for (const { id, source, preview } of byKind.film) {
    assert.equal(source, blob(cpp) + id + "/README.md");
    if (id === "films/parkour" || id === "films/twelve-steps-from-the-sea") {
      assert.equal(preview, undefined);
    } else {
      assert.match(id, /^films\/night-shift\/film\d\d$/);
      assert.equal(preview, raw(cpp) + id + "/frame.jpg");
    }
  }
});
