import { useEffect } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

const FONT_SPECS = [
  {
    file: "fonts/OpenMonoNerd-Regular.woff2",
    weight: "400",
    style: "normal",
  },
  {
    file: "fonts/OpenMonoNerd-Bold.woff2",
    weight: "700",
    style: "normal",
  },
  {
    file: "fonts/OpenMonoNerd-Italic.woff2",
    weight: "400",
    style: "italic",
  },
  {
    file: "fonts/OpenMonoNerd-BoldItalic.woff2",
    weight: "700",
    style: "italic",
  },
] as const;

let loadedPromise: Promise<void> | null = null;

export function ensureOpenMonoNerdLoaded(): Promise<void> {
  if (typeof document === "undefined" || typeof FontFace === "undefined") {
    return Promise.resolve();
  }
  if (!loadedPromise) {
    loadedPromise = Promise.all(
      FONT_SPECS.map(async (spec) => {
        const face = new FontFace(
          "OpenMono Nerd",
          `url('${staticFile(spec.file)}') format('woff2')`,
          {
            weight: spec.weight,
            style: spec.style,
            display: "block",
          },
        );
        const loaded = await face.load();
        document.fonts.add(loaded);
      }),
    )
      .then(() => document.fonts.ready)
      .then(() => undefined);
  }
  return loadedPromise;
}

/**
 * Blocks Remotion frame capture until all four self-hosted OpenMono Nerd WOFF2
 * faces (Regular, Bold, Italic, BoldItalic) are loaded into document.fonts.
 */
export function useVaporFonts(): void {
  useEffect(() => {
    const handle = delayRender("Loading OpenMono Nerd WOFF2 faces");
    ensureOpenMonoNerdLoaded()
      .then(() => continueRender(handle))
      .catch(cancelRender);
  }, []);
}

let displayReady: Promise<void> | undefined;

export function useFilmFonts(afterLoad?: () => void) {
  useEffect(() => {
    const handle = delayRender("Loading film typefaces");
    displayReady ??= Promise.all(["normal", "italic"].map(async style => {
      const src = staticFile("fonts/newsreader/Newsreader-" + style + "-latin.woff2");
      const face = new FontFace("Newsreader", "url(" + src + ") format('woff2')", {
        style, weight: "200 800",
      });
      document.fonts.add(await face.load());
    })).then(() => document.fonts.ready).then(() => undefined);
    let active = true;
    Promise.all([displayReady, ensureOpenMonoNerdLoaded()]).then(() => {
      if (active) afterLoad?.();
      continueRender(handle);
    }).catch(cancelRender);
    return () => { active = false; };
  }, [afterLoad]);
}
