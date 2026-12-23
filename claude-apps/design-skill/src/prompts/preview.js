// A quick preview of one layout, so that the user can choose between several.
import { clientFacts } from "./facts.js";
import { logoRules, themeRules } from "./shared-rules.js";

const WHAT_TO_SHOW = {
  landing:
    "the first screen of the page, exactly 1280px wide and 800px high, body overflow hidden",
  deck: "one board, exactly 1280px wide and 862px high, body overflow hidden, with all 5 slides and nothing else: no labels, captions, numbers or notes on the board. Place the slides with position absolute, overflow hidden, each edge clearly visible against the board: slide 1 left 16 top 16 width 831 height 467; slide 2 left 863 top 16 width 401 height 225; slide 3 left 863 top 258 width 401 height 225; slide 4 left 16 top 499 width 616 height 347; slide 5 left 648 top 499 width 616 height 347. On these small slides show only the title and the main thing, large enough to read",
  pdf: "the whole sheet, exactly 794px wide and 1123px high, body overflow hidden",
};

/**
 * @param {import('../formats.js').Piece} format
 * @param {import('../state.js').Layout} layout
 * @param {import('../state.js').Layout[]} others  The other layouts on offer.
 */
export function previewPrompt(format, layout, others) {
  const names = others.map((other) => other.name).join("; ");
  const besideOthers = others.length
    ? `The client sees it beside these others, so keep to its own skeleton and never slide back to the usual headline with a card beside it: ${names}.\n`
    : "";
  return `You are the lead designer. Make a quick but beautiful preview of ONE layout, so that the client can choose. Show ${WHAT_TO_SHOW[format]}.

${clientFacts()}

The layout, "${layout.name}": ${layout.spec}
${besideOthers}
${themeRules}${logoRules()}

Use their real words and items, never grey boxes. Show the thing with the finish of a shipped product: true small details, clear steps in size, generous space. Inside a picture of the product, everyday sample content is welcome, such as a page called "Office move". Never invent facts about the business: a price, customer or number they did not give is left out, or clearly named "Example". Text at least ${format === "pdf" ? 13 : 15}px. Everything on one grid, nothing cut off. No drawn scenes, people or objects: real interface, information and simple diagrams only. One complete HTML document, no JavaScript, no pictures from the web, no comments, at most 8500 characters. Reply with only the HTML, starting with <!DOCTYPE html>.`;
}
