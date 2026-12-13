import assert from "node:assert/strict";
import test from "node:test";
import { Script } from "node:vm";
import { scorePath } from "../src/engine/prediction.ts";
import { anthropic, internalOpenAI, internalAnthropic, lossTrack, odds, openAI,
  otherReleases, pieces, sonnets, split, target, whole } from "../src/episodes/perplexity/measurements.ts";
import { expandedTrack, labPage, wordPaths } from "./perplexity.mjs";
import { verifyPoints } from "./perplexity-sources.mjs";

const near = (a,b) => assert(Math.abs(a-b)<1e-10, a + " versus " + b);

test("the worked continuation scores exactly the eight bytes in sunlight", () => {
  assert.equal(target, "sunlight");
  assert.deepEqual(split, { tokens: 2, bytes: 8, bits: [1,3], total: 4, loss: 2, perplexity: 4, perByte: .5 });
  assert.deepEqual(whole, { tokens: 1, bytes: 8, bits: [4], total: 4, loss: 4, perplexity: 16, perByte: .5 });
  assert.equal(scorePath(["a","é","💧"],[.5,.25,1]).bytes, 7);
  assert.equal(scorePath([" "],[1]).perplexity, 1);
  const many = scorePath(Array(4096).fill("x"), Array(4096).fill(.25));
  assert.equal(many.total,8192);
  assert.equal(many.perplexity,4);
});

test("invalid conditional probabilities, missing tokens and invalid cuts fail", () => {
  for (const p of [NaN, -1, 0, Infinity, 1.01, "0.5", null]) {
    assert.throws(() => scorePath(["x"],[p]), RangeError);
  }
  for (const tokens of [[], [""], ["a","b"], Array(1)]) {
    assert.throws(() => scorePath(tokens,[.5]), RangeError);
  }
  for (const i of [-1, 0, 3.2, 8, NaN]) assert.throws(() => wordPaths(pieces,odds,[i]), RangeError);
  for (const n of [0, .5, NaN, Infinity]) assert.throws(() => wordPaths(pieces,[1,n],[]), RangeError);
  assert.throws(() => wordPaths(["é"],[2],[]), RangeError);
  assert.throws(() => wordPaths(Array(1),[2],[]), RangeError);
});

test("regrouping keeps the total cost across all 128 splits and all 256 slider pairs", () => {
  for (let x=1;x<=16;x++) for (let y=1;y<=16;y++) for (let mask=0;mask<128;mask++) {
    const cuts = Array.from({length:7},(_,i)=>i+1).filter(i=>mask & (1<<(i-1)));
    const { a,b,tokens }=wordPaths(pieces,[x,y],cuts);
    assert.equal(tokens.join(""), target);
    assert.equal(a.tokens, cuts.length+1);
    near(a.total,b.total);
    near(a.perByte,b.perByte);
    near(a.perplexity,(x*y)**(1/a.tokens));
    near(b.perplexity,x*y);
  }
  const {a,b}=wordPaths(pieces,odds,[3],8);
  assert(a.perplexity < b.perplexity && a.perByte > b.perByte);
});

test("record steps use calendar months and do not erase higher observations", () => {
  const series=lossTrack(openAI);
  assert.deepEqual(series.slice(4,9).map(p=>p.best), [.876,.876,.876,.876,.871]);
  assert.equal(series.filter(p=>p.date>="2026-02" && p.loss===p.best).length, 5);
  near(series[8].x-series[4].x, 12/56);
  assert(series[5].y < series[5].recordY);
  assert.equal(series[0].loss,.986);
  assert.equal(series.at(-1).loss,.761);
  assert.equal(anthropic.at(-1)[2],.237);
  assert.deepEqual(sonnets.map(p=>p.slice(2)),[[.279,130],[.279,132.9],[.279,140.5]]);
  const full=expandedTrack([...anthropic,...otherReleases],internalAnthropic);
  assert.deepEqual(full.filter(p=>p.internal).map(p=>[p.loss,p.best]),[[.238,.248],[.231,.237],[.225,.237]]);
  assert.equal(full.at(-1).x,1);
  assert.equal(full.at(-1).y,1);
  assert(full.at(-1).recordY < 1);
  assert(full.filter(p=>p.date==="2026-09").every((p,_,all)=>p.x===all[0].x));
  assert.equal(expandedTrack(openAI, internalOpenAI).at(-1).best,.761);
});

test("compare both saved pages, including dates, series, internal points and figure 2", () => {
  const point=series=>([month,model,value])=>({month,model,value,series});
  const points=[...openAI.map(point("Released models")), ...internalOpenAI.map(point("Internal model"))];
  const data = JSON.stringify({datasets:{points,guides:[]}});
  const article = JSON.stringify(data);
  const labels = (name, rows, field=2) => rows.map(r=>{
    const [year,m]=r[0].split("-");
    const month="Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[Number(m)-1];
    return 'aria-label="'+name+' · '+r[1]+': '+r[field]+' '+month+' '+year+'"';
  }).join("\n");
  const text = [labels("Released, lowest loss so far",anthropic),labels("Other released models",otherReleases),
    labels("Internal models",internalAnthropic),labels("Anthropic: top released models",sonnets,3)].join("\n");
  assert.deepEqual(verifyPoints(article,text),{openAI:14,anthropic:22,capabilities:3});
  assert.throws(()=>verifyPoints(article.replace("0.986","0.987"),text));
  assert.throws(()=>verifyPoints(article,text.replace("140.5","141")));
  assert.throws(()=>verifyPoints(article,text.replace("Sep 2026","Oct 2026")));
  assert.throws(()=>verifyPoints(article,text.replace("Other released models","Internal models")));
});

test("the offline lab and the episode share the calculator and plotted points", () => {
  const html=labPage();
  assert(!/@@[A-Z]+@@|<script[^>]*src=|<link |<img /.test(html));
  assert(html.includes("default-src 'none'"));
  const data=JSON.parse(html.match(/id="data">(.*?)<\/script>/s)[1]);
  assert.deepEqual(data.charts,[lossTrack(openAI),lossTrack(anthropic)]);
  assert.deepEqual(data.expanded.map(r=>r.length),[14,22]);
  const js=html.split("<script>")[1].split("</script>")[0];
  new Script(js);
  assert(js.includes(scorePath.toString()));
  assert(js.includes(wordPaths.toString()));
  for (const [,id] of js.matchAll(/\$\("([-\w]+)"\)/g)) assert(html.includes('id="'+id+'"'), id);
});
