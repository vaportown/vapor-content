// Public figures used for commentary. Keep captures in the ignored media
// directory. A fresh source must agree with the planned crop and annotations.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { withRenderBrowser } from "./render-browser.mjs";
import { excerpts } from "../src/episodes/absolute-shtuka/figures.ts";
import { figures } from "../src/episodes/perplexity/figures.ts";
import sources from "../src/episodes/perplexity/sources.json" with { type: "json" };

const plans = new Map([
  ["perplexity", { figures, references: sources.references }],
  ["absolute-shtuka", { figures: excerpts, pdf: true }],
]);
const root = resolve(import.meta.dirname, "..");
const hash = data => createHash("sha256").update(data).digest("hex");
const site = (spec, references) => spec.url ?? references[spec.source][1];

export function checkGeometry(spec, { width, height, labels }) {
  if (width !== spec.width || height !== spec.height) {
    throw new Error("The source layout changed. Inspect the " + width + " × " + height + " crop.");
  }
  for (const [x, y, label] of Object.values(spec.anchors)) {
    if (!labels.some(([s, u, v]) => s.replace(/\s+/g," ").includes(label) &&
        Math.abs(u-x) <= 1 && Math.abs(v-y) <= 1)) throw new Error("Recheck the source position of " + label);
  }
}

export function checkFigure(data, spec, digest) {
  const [width, height] = spec.pixels ?? [2 * spec.width, 2 * spec.height];
  if (data.length < 24 || data.toString("hex",0,8) !== "89504e470d0a1a0a" ||
      data.readUInt32BE(16) !== width || data.readUInt32BE(20) !== height || hash(data) !== digest ||
      (spec.sha256 && spec.sha256 !== digest)) throw new Error("Figure bytes differ from the source record.");
}

async function screenshot(page, spec) {
  const box = await page.evaluate(async (selector, ids) => {
    const source = document.querySelectorAll(selector);
    const nodes = ids.map(i => source[i]);
    if (nodes.some(n => !n)) throw new Error("The page is missing a figure.");
    await document.fonts.ready;
    nodes[0].scrollIntoView({block:"center", behavior:"instant"});
    await new Promise(done => setTimeout(done, 1250));
    await document.fonts.ready;
    const rects = nodes.map(f => f.getBoundingClientRect());
    const left = Math.floor(rects[0].left), top = Math.floor(rects[0].top);
    const width = Math.ceil(rects.at(-1).right) - left;
    const height = Math.ceil(Math.max(...rects.map(f => f.bottom))) - top;
    const labels = nodes.flatMap(node => [...node.querySelectorAll("g[aria-label] circle, tr, th")].map(c => {
      const r = c.getBoundingClientRect();
      return [c.parentNode.getAttribute("aria-label") ?? c.innerText,
        Math.round(r.x+r.width/2-left), Math.round(r.y+r.height/2-top)];
    }));
    return {x:left+scrollX, y:top+scrollY, width, height, labels};
  }, spec.selector, spec.indexes);
  checkGeometry(spec, box);
  const { labels, ...clip } = box;
  const { value } = await page._client().send("Page.captureScreenshot", {format:"png", clip:{...clip,scale:1}});
  return Buffer.from(value.data, "base64");
}

// Keep source files and crops out of Git. Pin the input PDF instead of
// requiring different Poppler versions to emit byte-identical PNGs.
export function pdfExcerpt(document, spec, run = execFileSync) {
  const { pdfSha256, x, y, width, height, scale, page } = spec;
  if (hash(document) !== pdfSha256 || document.toString("ascii",0,5) !== "%PDF-") {
    throw new Error("Manuscript bytes differ from the pinned edition.");
  }
  if (![x,y,width,height,scale,page].every(Number.isSafeInteger) ||
    x < 0 || y < 0 || scale < 1 || scale > 12 || page < 1 ||
    width < 1 || height < 1 || width*height*scale*scale > 16000000) {
    throw new Error("Invalid manuscript crop.");
  }
  return run("pdftoppm", ["-png", "-singlefile", "-r", String(72*scale),
    "-f", String(page), "-l", String(page), "-x", String(x*scale), "-y", String(y*scale),
    "-W", String(width*scale), "-H", String(height*scale), "-"],
    {input:document, timeout:30000, maxBuffer:64000000});
}

async function download(url) {
  const r = await fetch(url, {redirect:"error", signal:AbortSignal.timeout(45000)});
  if (!r.ok) throw new Error("Could not download " + url);
  return Buffer.from(await r.arrayBuffer());
}

async function capture(dir, { figures, references, pdf }) {
  const manifest = {};
  const groups = Map.groupBy(Object.entries(figures), ([, spec]) => site(spec, references));
  async function read(browser) {
    for (const [url, entries] of groups) {
      if (new URL(url).protocol !== "https:") throw new Error("Use a public HTTPS source.");
      const document = pdf ? await download(url) : undefined;
      let page;
      try {
        if (!pdf && !entries[0][1].url) {
          page = await browser.newPage({context:()=>null, logLevel:"error", indent:false,
            pageIndex:0, onBrowserLog:()=>{}, onLog:()=>{}});
          await page.setViewport({width:1550, height:2370, deviceScaleFactor:2});
          await page.goto({url,timeout:50000});
          if (new URL(await page.evaluate(() => location.href)).origin !== new URL(url).origin) {
            throw new Error("The source redirected to a different site.");
          }
        }
        for (const [name, spec] of entries) {
          const data = pdf ? pdfExcerpt(document,spec) :
            page ? await screenshot(page, spec) : await download(url);
          const sha256 = hash(data);
          checkFigure(data, spec, sha256);
          writeFileSync(resolve(dir, name + ".png"),data);
          manifest[name] = {url, spec:hash(JSON.stringify(spec)), sha256};
          console.log("[figures]", name, sha256);
        }
      } finally { if (page) await page.close(); }
    }
  }
  if (pdf) await read();
  else await withRenderBrowser(await import("@remotion/renderer"), root,
    ({puppeteerInstance}) => read(puppeteerInstance));
  writeFileSync(resolve(dir, "captures.json"), JSON.stringify(manifest,null,2)+"\n");
}

export function verifyFigures(episode, base = root) {
  const plan = plans.get(episode);
  if (!plan) return;
  const dir = resolve(base, "public/media", episode);
  const file = resolve(dir, "captures.json");
  if (!existsSync(file)) throw new Error("Capture the article figures with npm run figures -- --episode=" + episode + " --capture");
  const record = JSON.parse(readFileSync(file));
  for (const [name, spec] of Object.entries(plan.figures)) {
    const row = record[name];
    if (row?.url !== site(spec, plan.references) || row.spec !== hash(JSON.stringify(spec))) {
      throw new Error("The capture plan changed for " + name);
    }
    checkFigure(readFileSync(resolve(dir,name+".png")),spec,row.sha256);
  }
}

if (import.meta.main) {
  const { values: { episode, capture: get } } = parseArgs({ options: {
    episode: { type:"string" }, capture: { type:"boolean" },
  } });
  if (!plans.has(episode)) throw new Error("Choose a film with published figures.");
  if (get) {
    const media = resolve(root, "public/media");
    const dest = resolve(media,episode);
    mkdirSync(media,{recursive:true});
    if (existsSync(dest)) throw new Error("Keep the prior source captures in a separate folder before recapturing.");
    const tmp = mkdtempSync(resolve(media,".figures-"));
    try {
      await capture(tmp, plans.get(episode));
      renameSync(tmp,dest);
    } finally { rmSync(tmp,{recursive:true,force:true}); }
  }
  verifyFigures(episode);
  console.log("[figures] Verified local images for " + episode);
}
