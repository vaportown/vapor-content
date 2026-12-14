// Check the browser's text runs after the font faces load. A whole paragraph
// can share a bounding box with another even when the two lines never touch.
type Box = Pick<DOMRectReadOnly, "left" | "top" | "right" | "bottom">;
type Run = Box & { label: string; group: object };
export const layoutPrefix = "Film lettering ";

export function typeWarnings(stage: Box, runs: readonly Run[]) {
  const issues = new Set<string>();
  for (const [i, a] of runs.entries()) {
    if (a.left < stage.left - 2 || a.top < stage.top - 2 ||
        a.right > stage.right + 2 || a.bottom > stage.bottom + 2) {
      issues.add("Off frame · " + a.label);
    }
    for (let j = 0; j < i; j++) {
      const b = runs[j]!;
      if (a.group === b.group) continue;
      const x = Math.min(a.right,b.right) - Math.max(a.left,b.left);
      const y = Math.min(a.bottom,b.bottom) - Math.max(a.top,b.top);
      // Italic bearings and the line boxes of stacked type can intersect
      // by a few pixels. Flag substantial intrusion into the shorter run.
      if (x > Math.max(6, .13 * Math.min(a.right-a.left, b.right-b.left)) &&
          y > .46 * Math.min(a.bottom-a.top, b.bottom-b.top)) {
        issues.add("Overlap · " + b.label + " / " + a.label);
      }
    }
  }
  return [...issues];
}

const short = (text: string) => text.replace(/\s+/g, " ").trim().slice(0, 38);

export function inspectLettering(stage: HTMLElement) {
  const walker = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const runs: Run[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement;
    if (!parent || !short(node.textContent ?? "") || parent.closest("style,defs,script,title,desc")) continue;
    let opacity = 1;
    const clips = [];
    for (let el: Element | null = parent; el && el !== stage; el = el.parentElement) {
      const css = getComputedStyle(el);
      opacity *= Number(css.opacity);
      if (css.visibility === "hidden" || opacity < .06) { opacity = 0; break; }
      if (css.overflow === "hidden" || css.overflow === "clip") clips.push(el.getBoundingClientRect());
    }
    if (!opacity) continue;
    range.selectNodeContents(node);
    const label = short(parent.textContent ?? "");
    for (const rect of range.getClientRects()) {
      let { left, top, right, bottom } = rect;
      // A moving roll of filenames can have forty lines behind the mask.
      for (const clip of clips) {
        left = Math.max(left, clip.left);
        top = Math.max(top, clip.top);
        right = Math.min(right, clip.right);
        bottom = Math.min(bottom, clip.bottom);
      }
      if (right-left >= 2 && bottom-top >= 2) runs.push({ left, top, right, bottom, label, group: node });
    }
  }
  return typeWarnings(stage.getBoundingClientRect(), runs);
}
