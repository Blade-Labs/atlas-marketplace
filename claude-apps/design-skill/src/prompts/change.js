// A change to a finished design. Claude answers with exact pieces to replace, so it takes seconds.
import { FORMATS } from "../formats.js";
import { LIBRARY } from "../theme/library.js";
import { clientFacts } from "./facts.js";
import { quoted } from "./quoted.js";
import { logoRules, themeRules } from "./shared-rules.js";

/**
 * @param {import('../formats.js').Piece} format
 * @param {string} html      The design as it is.
 * @param {string} request   What the user said.
 * @param {{label: string, html: string} | null} part  What the user pointed at.
 */
export function changePrompt(format, html, request, part) {
  const pointedAt = part
    ? `\nThey pointed at this part of it, "${part.label}":\n${part.html}`
    : "";
  return `You are the lead designer. The client looks at the ${FORMATS[format].name} you made and says:
${quoted(request)}${pointedAt}

${clientFacts()}

${themeRules}${logoRules()}

Do what they ask everywhere it matters, and nothing they did not ask. Think of what they mean: if a price should be more visible, also give it the room it needs. Keep everything on the grid, on a phone too. Never invent facts.

Reply with one JSON object per line and nothing else:
{"see":"what you changed, in plain words for the client, at most 12 words","find":"text copied exactly from the HTML, long enough to occur only once","replace":"what to put in its place"}
Use as many lines as needed, each with a different "find". If they want other colours or another lettering overall, reply with one line {"theme":"id","see":"what you changed"} from this list, and no other line unless needed: ${LIBRARY.map((theme) => theme.id).join(", ")}. If the change is so large that most of the design must be made again, reply with only {"redo":true}. If they only ask something, or you cannot do it, reply with only {"see":"a short answer"}.

The HTML:
${html}`;
}
