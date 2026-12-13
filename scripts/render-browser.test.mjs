import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { verifyBrowser, withRenderBrowser } from "./render-browser.mjs";
import { renderOptions } from "./render-episode.mjs";
import { stillsFor } from "./film-previews.mjs";

function fixture(t) {
  const project = realpathSync(mkdtempSync(join(tmpdir(), "episode-test-")));
  t.after(() => rmSync(project, { recursive: true, force: true }));
  const build = join(project, "node_modules/.remotion/chrome-for-testing/123.4.5.6");
  const path = join(build, "linux64/chrome-linux64/chrome");
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, "");
  return { project, path, build };
}

test("browser selection requires a versioned Remotion download and rejects executable overrides", t => {
  const { project, build, path } = fixture(t);
  const verify = path => verifyBrowser({ type: "local-puppeteer-browser", path }, project);
  assert.equal(verify(path), "123.4.5.6");
  assert.throws(() => verifyBrowser({ type: "user-defined-path", path }, project));
  assert.throws(() => verifyBrowser({ type: "no-browser" }, project));
  assert.throws(() => verify(path.replace("123.4.5.6", "stable")));
  const installed = join(project, "Google Chrome.app/Contents/MacOS/Google Chrome");
  mkdirSync(dirname(installed), { recursive: true });
  writeFileSync(installed, "");
  assert.throws(() => verify(installed));
  const alias = join(build, "mac-arm64/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
  mkdirSync(dirname(alias), { recursive: true });
  symlinkSync(installed, alias);
  assert.throws(() => verify(alias), /symlink/);
  const parentAlias = join(build, "linux-arm64/chrome-linux-arm64");
  mkdirSync(dirname(parentAlias), { recursive: true });
  symlinkSync(dirname(path), parentAlias, "dir");
  assert.throws(() => verify(join(parentAlias, "chrome")), /symlink/);
});

test("the browser closes after an export error or a version mismatch", async t => {
  const { project, path } = fixture(t);
  let product = "Chrome/123.4.5.6";
  let closed = 0;
  const browser = {
    connection: { send: async () => ({ value: { product } }) },
    close: async () => { closed++; },
  };
  const renderer = {
    async ensureBrowser(options) {
      assert.deepEqual(options, { chromeMode: "chrome-for-testing" });
      return { type: "local-puppeteer-browser", path };
    },
    async openBrowser(name, options) {
      assert.equal(name, "chrome");
      assert.equal(options.browserExecutable, path);
      assert.equal(options.chromeMode, "chrome-for-testing");
      const { flags, features, headless, gl } = options.chromiumOptions;
      assert.equal(headless, true);
      assert.equal(gl, "angle");
      assert.equal(flags["mute-audio"], true);
      assert.equal(flags["run-all-compositor-stages-before-draw"], true);
      assert.deepEqual(features, { PaintHolding: false, MacAppCodeSignClone: false });
      return browser;
    },
  };
  const render = () => withRenderBrowser(renderer, project, async options => {
    assert.equal(options.puppeteerInstance, browser);
    assert.equal(options.browserExecutable, path);
    throw new Error("export error");
  });
  await assert.rejects(render(), /export error/);
  assert.equal(closed, 1);
  product = "Chrome/123.4.5.7";
  await assert.rejects(render(), /Expected Chrome/);
  assert.equal(closed, 2);
});

test("custom stills preserve station names even at coincident frames", () => {
  const { id, frames, stills, video } = renderOptions([
    "--episode=absolute-shtuka", "--stills-only", "--frames=9,0,7,0",
  ]);
  assert.equal(id, "AbsoluteShtuka-16x9");
  assert.equal(stills, true);
  assert.equal(video, false);
  const narration = { fps: 10, stations: [{ id: "one", startSec: 0, endSec: 1 }] };
  assert.deepEqual(stillsFor(narration, frames, 10), new Map([
    [7, new Set(["01-one", "frame-000007"])],
    [0, new Set(["frame-000000"])],
    [9, new Set(["frame-000009"])],
  ]));
  assert.throws(() => stillsFor(narration, [10], 10), RangeError);
  assert.equal(renderOptions(["--videos-only"]).stills, false);
});

test("fail before rendering on invalid IDs, conflicting flags, or malformed frames", () => {
  for (const arg of ["", "1,", "-1", "1.5", "1e2", "1, 2", "9007199254740992"]) {
    assert.throws(() => renderOptions([`--frames=${arg}`]));
  }
  assert.throws(() => renderOptions(["--videos-only", "--stills-only"]));
  assert.throws(() => renderOptions(["--videos-only", "--frames=0"]));
  assert.throws(() => renderOptions(["--episode=../another"]));
  assert.throws(() => renderOptions(["--composition=../other"]));
  assert.throws(() => renderOptions(["--browser-executable=chrome"]));
});

test("a composition selects its own episode and cannot overwrite a different movie", () => {
  for (const name of ["atmosphere", "studies", "sun-pat", "absolute-shtuka"]) {
    assert.throws(() => renderOptions(["--episode=" + name, "--composition=SunPath-16x9", "--videos-only"]));
  }
  assert.equal(renderOptions(["--composition=SunPath-16x9"]).episode, "sun-path");
  assert.equal(renderOptions(["--episode=sun-path", "--composition=SunPath-16x9"]).id, "SunPath-16x9");
  assert.equal(renderOptions(["--episode=custom", "--composition=Custom-16x9"]).id, "Custom-16x9");
});
