import { editClock } from "../../engine/edit";
import cut from "./narration.generated.json";
import music from "./score.generated.json";

export { cut, music };
export const { beat, cue } = editClock(cut);
