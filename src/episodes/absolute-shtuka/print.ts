import { editClock, type Cut } from "../../engine/edit.ts";

// Catch a missing drawing even on a long hold. The background can survive
// the loss of an entire SVG, with captions and headings intact.
export function abcChecks(cut:Cut) {
  const { beat }=editClock(cut);
  const area=(name:string,x:number,y:number,w:number,h:number,coverage:number,luma=84) =>
    ({name,x,y,w,h,coverage,luma});
  return Array.from({length:cut.totalFrames},(_,frame)=>{
    const t=frame/cut.fps;
    if (t<beat("title")-.29) return [
      area("first announcement",240,130,426,126,.09),
      area("second announcement",1230,130,462,126,.09),
      area("common equation",660,558,600,156,.065),
    ];
    if (t>=beat("no") && t<beat("trail")-.26)
      return [area("abc manuscript",936,294,894,312,.75,184)];
    if (t>=beat("near") && t<beat("split")-.3)
      return [area("cube",1056,312,558,504,.24)];
    if (t>=beat("eight")+.4 && t<beat("law")-.18)
      return [area("hit count",1554,78,252,120,.065)];
    if (t>=beat("twist")+1 && t<beat("all")-.22) return [
      area("original bundle",108,270,1698,246,.012,68),
      area("Frobenius pullback",108,516,1698,300,.012,68),
    ];
    if (t>=beat("sorry")+.7 && t<beat("missing")-.2)
      return [area("proof placeholder",1422,744,210,84,.048)];
    if (t>=beat("first","digits") && t<beat("tower")-.2)
      return [area("digits in W",348,660,1134,168,.068)];
    return undefined;
  });
}
