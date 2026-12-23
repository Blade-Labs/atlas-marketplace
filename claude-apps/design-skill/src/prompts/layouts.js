// Four plans for a layout, each with another idea of what to show and how.
import { FORMATS } from "../formats.js";
import { state } from "../state.js";
import { clientFacts } from "./facts.js";

const HOW_THEY_DIFFER = {
  landing:
    "If this is a place with many things to find, compare or do, the things themselves fill the first screen in all four, and the layouts differ in how visitors find them. If it is about one thing, the first screen shows that thing at work.",
  deck: "Each layout tells the story in 5 slides in another order, with another kind of slide in the lead. Decide from who listens and what they must decide.",
  pdf: "Each layout is another use of the one sheet: what gets the most space, and the path of the eye. Decide from how the sheet reaches the reader and what they do next.",
};

const FIND_VIEWS = `First look past the words at the thing itself. What does it make, keep, show or change for the people who use it, that can truly be seen on a screen? Go one step further than the client did. If they say "notes for a team", the thing is a page with its links, who wrote what, the search that finds it, the question it answers. If they sell a service, it is what the customer holds afterwards. Write five views, each concrete enough to draw, each true to what they told you.

`;

const VIEWS_LINE =
  'first this one:\\n{"views":["five true views of the thing, each 8 to 18 words"]}\\nthen ';

/** Ways to begin a page. When the user asks for other layouts, a few drawn by chance help. */
const OPENINGS = [
  "one thing, very large",
  "a list people can scan",
  "a side by side comparison",
  "a question the visitor answers",
  "steps in their order",
  "a live preview of the thing itself",
  "groups to choose from",
  "a search or a filter",
  "a table of facts",
  "a short story from top to bottom",
  "the most asked questions",
  "prices or terms first",
  "proof and real numbers first",
  "a menu or index",
  "a calendar or timeline",
  "a large statement and one action",
];

function drawOpenings(count) {
  const left = [...OPENINGS];
  return Array.from(
    { length: count },
    () => left.splice(Math.floor(Math.random() * left.length), 1)[0],
  );
}

/**
 * @param {import('../formats.js').Piece} format
 * @param {import('../state.js').Layout[]} previous  The layouts the user has just seen.
 * @param {string} [wish]  What the user wants instead.
 */
export function layoutsPrompt(format, previous, wish) {
  const hasViews = state.views?.length > 0;
  const seen = previous.length ? alreadySeen(format, previous, wish) : "";
  return `You are the lead designer of a studio known for pages that people understand at once and still remember next week. The theme, its colours and lettering, is decided apart. Plan FOUR layouts of a ${FORMATS[format].name}.

${clientFacts()}

The visitor's job says what they need. It does not say how to show it: that is your work now.

${hasViews ? "" : FIND_VIEWS}Then four layouts:
- Each is built around ANOTHER view of the thing, or another way into it, and shows it large and working, never described.
- Each has ANOTHER skeleton. As four small grey thumbnails nobody would take two for the same page. Vary what fills the screen, where the words stand, how dense it is, and how the eye travels. Words on the left with a picture on the right, or centred words above a picture, is what everybody does: at most ONE of the four may do that.
- Range: one that is calm and sure, one where the thing itself IS the page and the words live inside it, one that lets the content or the type do the work, and one the client would never have asked for but would be proud of. Each must still be understood in five seconds, and each must do the visitor's job.
- ${HOW_THEY_DIFFER[format]}
- Bold in the arrangement, plain in the meaning: no metaphors, no theme, no riddles, no invented world. They have no photos to give you: words, lists, prices, real interface, diagrams and colour must carry it, with no empty places for photos.${seen}

Reply with one JSON object per line and nothing else, ${hasViews ? "" : VIEWS_LINE}one line per layout:
{"name":"two to four plain words for the arrangement","idea":"when it is the best choice, at most 14 words, starting with Best","best":true for the one you would choose and false for the others,"spec":"for the designer, 80 to 120 words. Begin with the skeleton: the two to four big areas, where they stand and their rough share of the screen. Then what each holds, with the real words and items to show, and what follows below"}
Every line has all four: name, idea, best and spec. Write name and idea in their language.`;
}

function alreadySeen(format, previous, wish) {
  const names = previous.map((layout) => layout.name);
  const earlier = (state.shelf[format] || [])
    .flat()
    .filter((layout) => !names.includes(layout.name))
    .map((layout) => `"${layout.name}"`);
  const next = wish
    ? `They said: "${wish}". Follow it exactly. If they like one of these, or parts of two, start from that.`
    : `They want exactly FOUR others, clearly unlike all of these. By chance, let each one lead with one of these, if it serves the visitor's job: ${drawOpenings(4).join("; ")}. Replace one that does not fit with a better idea of your own.`;
  return `
They have seen these:
${previous.map((layout) => `"${layout.name}": ${layout.spec}`).join("\n")}
${earlier.join(", ")}
${next}`;
}
