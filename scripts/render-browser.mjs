import { realpathSync } from "node:fs";
import { relative, resolve, sep } from "node:path";

// Remotion selects the build pinned by @remotion/renderer. Check the cache
// path before launching anything, including a browser version probe.
export function verifyBrowser(status, project) {
  if (status.type !== "local-puppeteer-browser") {
    throw new Error("Remotion must provision Chrome for Testing.");
  }
  const cache = resolve(project, "node_modules/.remotion/chrome-for-testing");
  const [version, platform, ...rest] = relative(cache, status.path).split(sep);
  const target = {
    "mac-arm64": "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "mac-x64": "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    linux64: "chrome",
    "linux-arm64": "chrome",
    win64: "chrome.exe",
  }[platform];
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(version) || !target ||
      rest.join("/") !== `chrome-${platform}/${target}` ||
      realpathSync(status.path) !== status.path) {
    throw new Error(`Expected a versioned Chrome for Testing executable in ${cache} without symlinks.`);
  }
  return version;
}

export async function withRenderBrowser(renderer, project, render) {
  const chromeMode = "chrome-for-testing";
  const status = await renderer.ensureBrowser({ chromeMode });
  const version = verifyBrowser(status, project);
  const options = {
    chromeMode,
    browserExecutable: status.path,
    chromiumOptions: {
      gl: "angle",
      headless: true,
      // Wait for all tiles, including DOM overlays on top of ANGLE.
      flags: {
        "mute-audio": true, "disable-partial-raster": true,
        "run-all-compositor-stages-before-draw": true,
      },
      // Remotion merges features into its single --disable-features argument.
      features: { PaintHolding: false, MacAppCodeSignClone: false },
    },
  };
  const browser = await renderer.openBrowser("chrome", options);
  try {
    const { value } = await browser.connection.send("Browser.getVersion");
    console.log(`[render] ${value.product} at ${status.path}`);
    if (value.product.split("/")[1] !== version) {
      throw new Error(`Expected Chrome for Testing ${version}, received ${value.product}.`);
    }
    // Forward the launch options too, so a tab crash cannot change the browser.
    return await render({ ...options, puppeteerInstance: browser });
  } finally {
    await browser.close({ silent: false });
  }
}
