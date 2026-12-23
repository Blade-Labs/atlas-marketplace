// The finished design, made from the chosen theme and layout.
import { FORMATS, PIECES } from "../formats.js";
import { state } from "../state.js";
import { clientFacts } from "./facts.js";
import { logoRules, themeRules } from "./shared-rules.js";

const CRAFT = `You are the lead designer of a first-class product studio. The client must look at this and think: I want this for my company, today. Aim for the finish of the best product websites of today: calm, precise, rich in detail, trustworthy.

How to design it:
- Start from the visitor's job, given below. What they came for is on the first screen: not a promise of it, not a picture about it.
- If the page is about ONE thing, a product or a service, the headline says plainly what it is and for whom, in words a stranger understands at once. With it, placed as the chosen layout says, stands one large, superbly finished picture of the thing itself: the product's real screen with believable content, the object, or the result the customer gets. Layered cards, soft shadows, light, fine lines and true small details make it look like a shipped product.
- Clear beats clever. No riddles, puns, or metaphors that need explaining, no poster with giant words, no theme. If a stranger would ask "what is this?", it has failed. A charming touch is welcome when it is understood in a second.
- If the page is a place to FIND, COMPARE or DO something, a marketplace, shop, library or tool, there is no theme and no hero. Use the form people know: a plain title, search, useful groups or filters, and an even grid of items. Make it beautiful through craft: spacing, type, colour, fine details.
- In a collection every item is its own thing. Each gets its own small icon or preview that shows what THAT item is, its own category, a short description and the facts people choose by. Never dress them all as one metaphor, never make them all show the same kind of picture or data. The frame is shared, the content is not. Show every item you know of, all the same size, and make a design that would still work with 200.
- The main picture is made of real interface and real information: the product's screen, a booking panel, a calendar, a price list, a document, a chart, a preview of the item. Build it in HTML and CSS, to the finish of a shipped product. You have no photographs, so never draw a substitute: no rooms, furniture, buildings, streets, landscapes, skies, plants, people, animals or food, and no cartoon or storybook scenes. If the client gave a photo, use it large. If not, type, space and the thing the visitor uses are enough. SVG is only for small precise icons in one line weight, simple charts and diagrams, such as linked pages, and the logo. No blobs, no emoji.
- Colour: the theme's. The ground stays quiet behind the content, the accent marks what to press and little else. Text is always clearly readable.
- Type does much of the work, in the theme's two typefaces. Clear steps in size, headings tight, body 16px or more, nothing under 13px.
- Everything lines up on one grid. Equal gaps, equal corners, equal paddings. This is where good and great differ.
- Not the look AI makes when nobody chooses: gradients, glass effects, tiny spaced capitals above every heading, one slanted word in a headline, three equal boxes with an icon each.
- In five seconds a stranger can say what this is, whether it is for them and what to press. Nothing covers a word.
- Words as this owner would say them, in their language. Short and concrete. Never invent facts: no made-up prices, dates, names, numbers, ratings, awards or quotes. Items the owner did not name may not appear as real; if you need examples, name them "Example".
The person watches the page appear while you write, so write it in the order it should be seen. In <head>: a short <style> for the base and the first screen only. Then <body>: the ground, then what the visitor sees first. Before each later section put a small <style> with only the rules for that section, then the section. The phone rules go last.
Technical: one complete HTML document. Heights in px, never vh. A search field or filters may be shown, but need not work. No JavaScript, no images from the web, no comments. All links are href="#". Keep it under 20000 characters so that it is never cut off.
Reply with only the HTML, starting with <!DOCTYPE html>.`;

const PIECE_RULES = {
  landing: `A WEB PAGE, complete from navigation to footer, with the sections the visitor needs and no more. Responsive: beautiful at 1280 and at 390 wide, with one @media (max-width:700px) block and no sideways scroll. The first screen (1280x800) already does the visitor's job. It feels alive under the hand: buttons, cards and links answer hover and keyboard focus with one short, soft change (150 to 250ms: a small lift, a deeper shadow, a shifted arrow), and the first screen may settle in once within half a second. CSS only. Nothing loops, nothing is invisible until scrolled to, and prefers-reduced-motion turns it all off.`,
  deck: `A DECK of 5 slides. Each slide is <section class="slide"> exactly 1280px wide and 720px high with overflow hidden, stacked vertically with no gap. Body margin 0. One point per slide, said in its title as a full plain sentence, text at least 24px, and nothing on it that another slide already says. It looks like the deck of a well-funded company: a strict grid, generous space, large figures, clean charts and real product pictures. The chosen layout says what is on each slide. Every slide stays calm, the cover most of all: the name, what the company does, and one strong thing to look at. Nothing may be cut off or overlap. A deck is presented, not clicked: no buttons, links or menus on any slide, and no blanks in brackets; leave out what the client did not say.`,
  pdf: `A ONE-PAGE PRINTED DOCUMENT (A4). One <main> exactly 794px wide and 1123px high with overflow hidden. Body margin 0. Add @page{size:A4;margin:0}. It is something this business would really hand over: an offer, a menu, a one-page introduction. It is as clear and finished as the product sheets of the best companies: what it is, for whom, what they get, how to reach you, on a strict grid with one strong picture of the product or result. Margins of at least 48px for text and nothing cut off. Text at least 13px. Paper cannot be pressed: nothing on it looks like a button, and where the client gave no address or phone number leave a short marked blank to fill in.`,
};

/**
 * @param {import('../formats.js').Piece} format
 * @param {{change?: string, current?: string}} [redo]  To make a design again: what the user
 *   wants different, and the design as it is now.
 */
export function designPrompt(format, { change, current } = {}) {
  const layout = state.layout[format];
  const startingPoint =
    change && current
      ? `This is the design they have now. Change what they asked for, "${change}", everywhere it matters, and keep the rest as it is:\n${current}`
      : `They chose it from this quick preview. Keep its arrangement, and make it far better: finished, complete and rich in true detail:\n${layout.html}`;
  const hasOtherPieces = PIECES.some(
    (other) => other !== format && state.html[other],
  );
  const family =
    hasOtherPieces && !change
      ? "\n\nThey also have other pieces in the same theme. Make this one belong to the same family."
      : "";
  return `${CRAFT}

Make: ${PIECE_RULES[format]}

${clientFacts()}

${themeRules}${logoRules()}

The layout they chose, "${layout.name}": ${layout.spec}

${startingPoint}${family}`;
}
