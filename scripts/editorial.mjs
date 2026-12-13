import { editClock } from "../src/engine/edit.ts";

// A plan is optional. A dangling marker, missing source, or unmarked
// hypothesis is a broken edit. A late answer is a question for the editor.
export function reviewStory(cut, sources) {
  const plan = sources.story;
  if (plan === undefined) return { beats: [], warnings: [] };
  if (!plan?.question?.trim() || !plan.question.trim().endsWith("?")) {
    throw new Error("Write the viewer’s question in sources.story.question.");
  }
  const { cue } = editClock(cut);
  const seen = new Set();
  const beats = ["evidence","finding","test","limit","payoff"].map(role => {
    const { id, shot } = plan[role] ?? {};
    if (!id || !shot?.trim() || seen.has(id)) throw new Error("Choose a distinct cue and shot for " + role);
    seen.add(id);
    const { startSec, text } = cue(id);
    const note = sources.notes.find(n=>n.cues.includes(id));
    if (!note || (["evidence","finding"].includes(role) &&
        (!note.references.length || ["question","hypothesis","example"].includes(note.kind)))) {
      throw new Error("Anchor " + role + " in cited evidence at " + id);
    }
    return { role, id, shot, text, startSec };
  }).sort((a,b)=>a.startSec-b.startSec);
  const at = role => beats.find(b => b.role === role).startSec;
  const warnings = [];
  if (at("evidence") > 5) warnings.push("Can we see the evidence in the opening five seconds?");
  if (at("finding") > Math.min(25, cut.totalDurationSec/4)) {
    warnings.push("Can we establish one answer earlier? The first finding arrives at " + at("finding") + "s.");
  }
  if (beats.at(-1).role !== "payoff" || at("payoff") < cut.totalDurationSec * .7) {
    warnings.push("Return to the opening question at the end.");
  }
  return { beats, warnings };
}
