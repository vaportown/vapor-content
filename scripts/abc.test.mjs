import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { editClock } from "../src/engine/edit.ts";
import { planStrikes, playStrikes } from "../src/engine/strikes.ts";
import { excerpts } from "../src/episodes/absolute-shtuka/figures.ts";
import { readFilm } from "./film.mjs";
import { pdfExcerpt } from "./figures.mjs";
import { inspectFrame } from "./film-picture.mjs";

const film = readFilm("absolute-shtuka", {audio:false});
const { beat } = editClock(film.cut);

test("both bundles stay in the picture while they are compared", () => {
  const at = Math.floor(beat("legs","except") * film.cut.fps);
  const frame = new Uint8Array(320*180).fill(155);
  frame.fill(7, 320*86, 320*136);
  const result = inspectFrame({...film,lines:[]},at,frame,frame,frame);
  assert.equal(result.flash,false);
  assert.equal(result.missing,"Frobenius pullback");
});

test("the source PDF is pinned before cropping and the tool receives page-space coordinates", () => {
  const bytes = Buffer.from("%PDF-1.7");
  const header = {...excerpts.heading, pdfSha256:createHash("sha256").update(bytes).digest("hex")};
  let calls=0;
  const run=(command,args,opts)=>{
    calls++;
    assert.equal(command,"pdftoppm");
    assert.equal(opts.input,bytes);
    assert.deepEqual(args, ["-png","-singlefile","-r","432","-f","1","-l","1",
      "-x","1260","-y","420","-W","1152","-H","432","-"]);
    return "heading";
  };
  assert.throws(()=>pdfExcerpt(bytes,excerpts.heading,run),/pinned/);
  for(const values of [{page:0},{x:-1},{y:NaN},{scale:Infinity},{width:2.5},{height:100000}]){
    assert.throws(()=>pdfExcerpt(bytes,{...header,...values},run),/crop/);
  }
  assert.equal(pdfExcerpt(bytes,header,run),"heading");
  assert.equal(calls,1);
  assert.deepEqual(excerpts.blocks.pixels,[2148,78]);
});

test("the three marks and three positions share pitches on their respective spoken words",()=>{
  const {strikes}=film.score;
  const parts=cue=>strikes.filter(s=>s.cue===cue);
  assert.deepEqual(parts("marks").map(s=>s.note),[62,69,76]);
  assert.deepEqual(parts("block").map(s=>s.note),[62,69,76]);
  assert.deepEqual(parts("marks").map(s=>s.start),
    [beat("marks","zero"),beat("marks","three",1),beat("marks","128")]);
  assert.deepEqual(parts("block").map(s=>s.start),["first","middle","last"].map(w=>beat("block",w)));
  const rate=12000;
  const left=new Float32Array(rate),right=new Float32Array(rate);
  const testStrike={...parts("marks")[0],start:.1,end:.96};
  playStrikes([testStrike],rate,left,right);
  assert(left.subarray(0,1200).every(s=>s===0));
  assert(right.subarray(11520).every(s=>s===0));
  const peak=channel=>Math.max(...channel);
  assert(peak(left)>peak(right)&&peak(right)>0);
  const doubled=new Float32Array(left);
  playStrikes([testStrike],rate,doubled,right);
  assert.deepEqual(doubled,left.map(x=>2*x));
  assert.throws(()=>playStrikes([testStrike],rate,left,new Float32Array(1)),/buffers/);
  assert.throws(()=>playStrikes(strikes,rate,left,right),/outside/);
  const input=film.soundtrack.strikes[0];
  for(const bad of [{note:0},{note:56.3},{x:1.01},{x:NaN},{x:"0"},{x:null},{levelDb:5},{levelDb:-100},
    {levelDb:"-38"},{occurrence:0},{occurrence:"1"},{word:""},{word:null}]){
    assert.throws(()=>planStrikes(film.cut,[{...input,...bad}]),/quiet/);
  }
});
