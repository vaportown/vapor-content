import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { projection, reframe } from "../src/engine/crop.ts";
import { leader, monthNumber, period } from "../src/engine/observations.ts";
import { checkFigure, checkGeometry } from "./figures.mjs";
import { Script } from "node:vm";
import { scorePath } from "../src/engine/prediction.ts";
import { after, anthropic, before, claudeIndex, comparison, gptIndex, internalOpenAI, internalAnthropic,
  lossTrack, odds, openAI, otherReleases, outsideLine, pairs, pieces, preview, privateIndex, proposedLimit,
  releaseDays, solid, sonnets, split, target, whole, windowReading } from "../src/episodes/perplexity/measurements.ts";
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
    labels("Internal models",internalAnthropic),labels("Anthropic: top released models",claudeIndex),
    labels("OpenAI: top released models",gptIndex), labels("Anthropic: other released models",outsideLine),
    labels("Anthropic: internal models",privateIndex),
    ...pairs.map(p=>'aria-label="OpenAI · '+p.label+': '+p.score+' '+p.loss.toFixed(2)+'"')].join("\n");
  assert.deepEqual(verifyPoints(article,text),{openAI:14,anthropic:22,capabilities:34,pairs:4});
  assert.throws(()=>verifyPoints(article,text.replace("142.5 0.90","142.5 0.91")));
  assert.throws(()=>verifyPoints(article,text.replace("168 Apr","168 May")));
  assert.throws(()=>verifyPoints(article,text.replace("186.3","186.4")));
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
  for (const fn of [monthNumber,leader,period,windowReading]) assert(js.includes(fn.toString()));
  assert.deepEqual([data.gptIndex,data.claudeIndex,data.outsideLine,data.privateIndex].map(t=>t.length),[13,16,2,3]);
  assert.deepEqual(data.comparison,comparison);
  assert.equal(data.captures,undefined);
  const ids=Array.from(html.matchAll(/ id="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for (const [,id] of js.matchAll(/\$\("([-\w]+)"\)/g)) assert(html.includes('id="'+id+'"'), id);
});

test("month ends carry a record through gaps and use the earliest date on a tie", () => {
  for(const bad of ["2024-13","2023-00","2026-009","2026-4","202603","x2023-01"]) {
    assert.throws(()=>monthNumber(bad),RangeError);
  }
  assert.equal(monthNumber("2024-01")-monthNumber("2023-12"),1);
  const sample=[["2026-03","Later",3],["2026-01","First",3],["2026-02","Small",1]];
  assert.equal(leader(sample,"2026-03","higher")[1],"First");
  assert.equal(leader(sample,"2026-03","lower")[1],"Small");
  assert.equal(period(sample,"2026-01","2026-05","lower").perMonth,.5);
  assert.throws(()=>period(sample,"2026-03","2026-03","higher"),RangeError);
  assert.throws(()=>leader(sample,"2025-12","higher"),RangeError);
  assert.throws(()=>leader([["2026-01","Oops",NaN]],"2026-01","higher"),RangeError);
});

test("only the starting lineup changes in the replay, unpublished scores never win", () => {
  assert.equal(releaseDays,8);
  assert.equal(solid.anthropic.index.start[1],"Opus 4.7");
  assert.equal(preview.anthropic.index.start[1],"Mythos Preview");
  assert.equal(solid.anthropic.index.end,preview.anthropic.index.end);
  assert.deepEqual(solid.openAI,preview.openAI);
  near(solid.anthropic.index.change,18.3);
  near(preview.anthropic.index.change,11.4);
  near(preview.openAI.index.change,11);
  near(preview.anthropic.index.perMonth,2.28);
  assert.equal(after.anthropic.index.end[2],179.4);
  assert.equal(after.anthropic.loss.end[2],.237);
  assert.equal(after.openAI.loss.end[2],.761);
  near(after.anthropic.index.end[2]-after.openAI.index.end[2],3);
  for (const [lab,points,old,drop,prior] of [
    ["openAI",24.8,17.2,.115,.028],["anthropic",27.6,18.9,.027,.015],
  ]) {
    near(after[lab].index.change,points);
    near(before[lab].index.change,old);
    near(after[lab].loss.change,drop);
    near(before[lab].loss.change,prior);
    assert.equal(before[lab].index.months,12);
  }
  const alt=windowReading("2025-09","2026-09",true);
  assert(alt.openAI.index.change<after.openAI.index.change);
  assert(alt.anthropic.index.change>after.anthropic.index.change);
});

test("a threshold misses the stronger scorer, task and speed rankings reverse", () => {
  const [gpt,one,four,three]=pairs;
  assert.equal(gpt.loss,one.loss);
  near(one.score-gpt.score,15.2);
  assert(four.loss<proposedLimit && proposedLimit<three.loss && three.score>four.score);
  const [claude,astra]=comparison;
  assert(claude.rebuild>astra.rebuild && claude.strategy<astra.strategy);
  assert(claude.output>astra.output && claude.minutes>astra.minutes);
  for(const m of comparison)assert(Math.abs(m.minutes-m.tokens/m.output/60)<.2);
});

test("track the source through a camera move, catch a shifted or substituted figure", () => {
  const a=[0,0,800], b=[200,100,400];
  assert.deepEqual(reframe(a,b,-.1),a);
  assert.deepEqual(reframe(a,b,1.1),b);
  const pose=projection(1200,reframe(a,b,.5));
  assert.deepEqual(pose.map([240,190]),[280,280]);
  assert.equal(pose.left,-200);
  assert.throws(()=>projection(1200,[10,20,0]),RangeError);
  const plan={width:800,height:550,anchors:{first:[240,190,"Model: 0.75"]}};
  const actual={width:800,height:550,labels:[["Label · Model: 0.75",241,190]]};
  checkGeometry(plan,actual);
  assert.throws(()=>checkGeometry(plan,{...actual,width:799}),/layout/);
  assert.throws(()=>checkGeometry(plan,{...actual,labels:[["Model: 0.75",242,190]]}),/position/);
  assert.throws(()=>checkGeometry(plan,{...actual,labels:[["Model: 0.73",240,190]]}),/position/);
  const png=Buffer.alloc(24);
  png.write("89504e470d0a1a0a","hex");
  png.writeUInt32BE(1600,16);
  png.writeUInt32BE(1100,20);
  const hash=createHash("sha256").update(png).digest("hex");
  checkFigure(png,plan,hash);
  assert.throws(()=>checkFigure(png,{...plan,sha256:"other"},hash),/bytes/);
  assert.throws(()=>checkFigure(png,{...plan,width:600},hash),/bytes/);
  assert.throws(()=>checkFigure(Buffer.concat([png,png]),plan,hash),/bytes/);
});
