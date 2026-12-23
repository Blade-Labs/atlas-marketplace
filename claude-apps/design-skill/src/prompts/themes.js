// The choice of themes. Claude picks from the library and says why each one fits.
import { FORMATS } from "../formats.js";
import { session, state } from "../state.js";
import { LIBRARY } from "../theme/library.js";
import { clientFacts } from "./facts.js";

const PICTURES_FIELD =
  ',"refs":"what the attached pictures show. For a screenshot of their website: every item name, description, headline and menu label you can read, word for word, then its colours as hex and its type. For other pictures: colours, type, shapes and mood"';

const OWN_COLOUR_LINE = `
{"own":"#hex","base":"id of the library theme it fits best"} only if they name a brand colour of their own, or show one, and do not say they dislike their look. Otherwise leave this line out`;

/** Pictures are looked at once. After that their description is among the facts. */
export const needsPictures = () =>
  session.screenshots.length > 0 && !state.refs;

/**
 * @param {boolean} again  The user has seen themes before and wants others.
 * @param {string} [wish]  What they want instead.
 */
export function themesPrompt(again, wish) {
  const library = LIBRARY.filter((theme) => !state.seen.includes(theme.id)).map(
    (theme) =>
      [
        theme.id,
        theme.ground,
        theme.accent,
        theme.panel,
        theme.display,
        theme.radius,
        theme.suits,
      ].join(" | "),
  );
  const seen = again
    ? `\n- They have seen other themes and liked none enough.${wish ? ` They said: "${wish}". Follow that before anything else.` : ""}`
    : "";
  const pictures = needsPictures() ? PICTURES_FIELD : "";
  const ownColour = again ? "" : OWN_COLOUR_LINE;
  return `You are the brand designer of a first-class studio, meeting a new client.

${clientFacts()}

First work out the visitor's job: who opens this ${FORMATS[state.format].name}, what happened just before, what they came to get done, and what they must see first. If they say they do not like their current look, use it for facts only.

Then choose ${again ? "EIGHT" : "SIXTEEN"} themes from the library below, the best first. A theme is colours, lettering and corners, never a layout. Each was finished by a designer. The client compares them and picks one.
- The test for each: a well-run company in this business could put it on its website, invoices and app tomorrow, keep it for five years, and nobody would ask why. A theme that belongs to another trade is wrong, even when it is beautiful.
- First decide whether they sell fun: toys, a festival, sweets, parties. Software, a marketplace of tools, advice, care and trades do not, however playful their words are. If not, choose nothing marked FUN. If so, at least ${again ? "three" : "six"} marked FUN, then the most cheerful of the rest.
- Make it a real choice: light and dark${again ? "" : " (three or four dark, but none for small children)"}, quiet and stronger, different hues, different lettering. At most three with an accent of the same hue.${seen}

The library, one per line: id | background | accent | strong panel | lettering | corners | suits
${library.join("\n")}

Reply with one JSON object per line and nothing else, in this order:
{"about":"one sentence, at most 14 words, that shows you understood their business","job":"at most 60 words: who comes, what they came to get done, and what the first screen therefore shows"${pictures}}
{"taste":["2 to 6 short notes on what they like and avoid, only from what they said or showed, each at most 12 words"]}
{"brand":"their name, or a plain word for the business if they gave none","button":"what visitors do, 1 or 2 words","second":"a less important action, 1 or 2 words","chips":["three","short","words visitors would filter or choose by, at most 12 letters each"],"title":"a real item, service or topic of theirs, at most 16 letters","line":"one true sentence about it, at most 9 words","field":"what a visitor would type in a field, 1 to 3 words"}${ownColour}
then ${again ? "eight" : "sixteen"} lines:
{"id":"from the library","idea":"what this look does for this business, at most 9 plain words, never a type of person"}
These words use only facts they gave: never invent prices, dates, names, numbers or ratings. Write to them in their own language, and if that is not English, add "name" to each theme: its colours in two or three plain words.`;
}
