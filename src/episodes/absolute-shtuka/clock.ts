import { editClock, type Cut } from "../../engine/edit";
import narration from "./narration.generated.json";
import score from "./score.generated.json";

export const cut: Cut = narration;
export const music = score;
export const { beat, cue } = editClock(cut);
export type { Shot } from "../../engine/EditorialFilm";
