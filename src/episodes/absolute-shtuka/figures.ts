// Page coordinates in points measured from the top left. The downloaded
// manuscript must match this edition before either excerpt can be rendered.
const url = "https://raw.githubusercontent.com/openai/math/0a7d702ba75db81ba09de7600adeefcd637588c1/preprints/The-abc-conjecture-December-11-2026/paper.pdf";
const pdfSha256 = "6397398788d164cf8f11348445afe31452e764741f75aa04069867f339f36dbf";
const scale = 6;
function excerpt(page:number, x:number, y:number, width:number, height:number) {
  return { url, pdfSha256, page, x, y, width, height, scale, pixels:[width*scale,height*scale] };
}
export const excerpts = {
  heading: excerpt(1,210,70,192,72),
  blocks: excerpt(7,177,486,358,13),
};
