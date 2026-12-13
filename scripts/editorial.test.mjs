import assert from "node:assert/strict";
import test from "node:test";
import { reviewStory } from "./editorial.mjs";
import { readFilm } from "./film.mjs";

const { cut, sources } = readFilm("perplexity",{audio:false});
test("a viewer can check the opening observation, first answer, comparison, limit, and payoff at the spoken cue", () => {
  const result = reviewStory(cut, sources);
  assert.deepEqual(result.beats.map(b=>b.id),["read","public","count","hole","tests"]);
  assert.equal(result.beats[1].text,"Eight days.");
  assert.deepEqual(result.warnings,[]);
  assert.deepEqual(reviewStory(cut,{}),{beats:[],warnings:[]});
});

test("break on missing evidence, duplicated or stale IDs, flag pacing for review", () => {
  const change = (role,id) => reviewStory(cut, { ...sources,
    story: { ...sources.story, [role]: { id, shot: "Inspect the source" } },
  });
  assert.throws(()=>change("finding","race"),/cited evidence/);
  assert.throws(()=>change("test","public"),/distinct cue/);
  assert.throws(()=>change("limit","removed"),/No cue named/);
  assert.match(change("evidence","settings").warnings[0],/opening/);
  assert.match(change("finding","rates").warnings[0],/earlier/);
  assert.match(change("payoff","log").warnings[0],/opening question/);
});
