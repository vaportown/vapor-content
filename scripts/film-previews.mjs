// Multiple names can refer to one frame. Render the pixels once and keep both files.
export function stillsFor(narration, extra, duration, script) {
  const outputs = new Map();
  function add(frame, name) {
    if (!Number.isSafeInteger(frame) || frame < 0 || frame >= duration) {
      throw new RangeError(`Frame ${frame} is outside 0 to ${duration - 1}.`);
    }
    if (!outputs.has(frame)) outputs.set(frame, new Set());
    outputs.get(frame).add(name);
  }
  if (narration) {
    narration.stations.forEach(({ id, startSec, endSec }, index) => {
      if (!/^[\w-]+$/.test(id)) throw new Error(`Invalid station ID ${id}.`);
      const preview = script?.stations.find(s => s.id === id)?.preview;
      const cue = preview && narration.phrases.find(p => p.id === preview.cue && p.stationId === id);
      const seconds = cue ? cue.startSec + preview.offset : startSec + (endSec - startSec) * .7;
      if (preview && (!cue || !Number.isFinite(seconds) || seconds < startSec || seconds >= endSec)) {
        throw new Error("Invalid preview for station " + id);
      }
      const sample = seconds * narration.fps;
      add(Math.min(duration - 1, Math.round(sample)), `${String(index + 1).padStart(2, "0")}-${id}`);
    });
  } else {
    add(Math.min(90, duration - 1), "01-opening");
  }
  for (const frame of extra) add(frame, `frame-${String(frame).padStart(6, "0")}`);
  return outputs;
}
