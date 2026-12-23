// Claude looks at pictures of what it made and repairs what it sees.
import { clientFacts } from "./facts.js";

/** @param {import('../formats.js').Piece} format @param {string} html */
export function checkPrompt(format, html) {
  const pictures =
    format === "landing"
      ? "the page at 1280 wide from the top down, and last the first screen on a phone"
      : "all of it from the top down";
  return `You are the art director. The pictures show a design as it really looks: ${pictures}.

${clientFacts()}

Look without thinking of the code. In this order: anything broken, cut off, overlapping or empty; whether the visitor finds what they came for on the first screen; uneven gaps and things that do not line up; weak or unclear pictures and icons; text that is too small or too pale; anything stated as fact that the client did not say.
Repair the 3 to 8 faults that matter most. The colours and fonts are CSS variables of the theme: use them, write no hex colours. Reply with one JSON object per line and nothing else:
{"see":"the fault in plain words for the client, at most 12 words","find":"text copied exactly from the HTML, long enough to occur only once, on one line if you can","replace":"what to put in its place"}
If nothing needs repair, reply with {}.

The HTML:
${html}`;
}
