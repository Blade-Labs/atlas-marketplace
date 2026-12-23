// The two personal files of the skill. Claude writes only what is personal: everything else
// is the same for everybody and lies ready in skill/.
import { FORMATS } from "../formats.js";
import { state } from "../state.js";
import { themeVariables } from "../theme/css.js";
import { clientFacts } from "./facts.js";

const TASK = `You write the two personal files of a design skill: the files that let any Claude make new things in this person's taste, without seeing this conversation. The skill already has a router, a guide for each format, a working method and the exact theme as CSS. Do not repeat general design advice.

Reply in exactly this form and with nothing else:
{"name":"lowercase words with hyphens, from their business name, ending in -design, at most 40 characters","description":"one sentence under 260 characters: designs anything people will look at for this business, in its owner's taste, and when to use it, naming websites, decks, one-page PDFs, documents, posts, emails and app screens","idea":"two sentences: what every piece must feel like, and to whom"}
=== taste.md
# Taste
A first line that says whose taste this is and that it wins over general advice. Then:
## What they choose
Each line: the choice, the reason, and a concrete example from what they picked or said.
## What they turn down
The same, from what they passed over or asked to change.
## What they said, word for word
Short quotes from their own words and comments. Only real ones.
## Guesses
What you inferred and they did not confirm, each starting with "A guess:". A few quick picks between two themes are only a guess.
## Log
One line per decision so far, newest last. End with: "Add a line here after every piece: the date, what they chose or changed, and why."
=== brand.md
# Brand
## Who it is for
The business, its visitors, and what they come to get done.
## Colours at work
Which colour does which job and roughly how much of a page it covers, with exact hex. Where the strong panel goes. What never to do with the accent.
## Type at work
Which typeface for what, sizes for screen, slide and print.
## Pictures
What pictures show here, how they are built, what never to draw.
## Layout
The arrangement they chose and why it fits, which they passed over, and when another would be right.
## Words
How they sound, with three lines that fit and three that do not.

Rules: use exact values from the theme below. Never state facts about the business that the person did not give. No filler. taste.md at most 5000 characters, brand.md at most 6000.`;

/**
 * @param {string} [previous]  The two files as they are, to bring them up to date.
 * @param {string} [complaint]  What was off when the skill was tried.
 */
export function skillPrompt(previous, complaint) {
  const { format } = state;
  const layout = state.layout[format];
  const finished = Object.entries(state.html)
    .filter(([, html]) => html)
    .map(([piece, html]) => {
      const chosen = state.layout[piece];
      return `Their finished ${FORMATS[piece].name}, layout "${chosen?.name}" (${chosen?.spec}):\n${html}`;
    });
  const inTheMaking =
    !state.html[format] && layout
      ? `\n\nTheir ${FORMATS[format].name} is being made at this moment in the layout they chose, "${layout.name}" (${layout.spec}). The preview they picked:\n${layout.html}`
      : "";
  const reason = complaint
    ? `A fresh Claude used the skill to make "${state.task}". The person says this is off: "${complaint}". Change the rules that caused it, add it to the log, keep the rest.`
    : "They have chosen or changed things since. Bring the files up to date, add it to the log, keep the name and all that still holds.";
  const update = previous
    ? `\n\nThe two files as they are now:\n${previous}\n\n${reason}`
    : "";
  return `${TASK}

${clientFacts({ withWebsite: false })}

The theme, exact values:
${themeVariables(state.theme)}

${finished.join("\n\n")}${inTheMaking}${update}`;
}
