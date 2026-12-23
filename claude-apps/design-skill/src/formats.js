// What the app can make, and the sizes it is drawn in.

/** @typedef {'landing' | 'deck' | 'pdf'} Piece  A piece of work the user can ask for. */

/** The pieces, in the order they are offered. @type {Piece[]} */
export const PIECES = ["landing", "deck", "pdf"];

/** Page sizes in pixels, for the pieces and for the smaller pictures the app shows. */
export const FORMATS = {
  landing: { name: "website", width: 1280, height: 1500 },
  deck: { name: "deck", width: 1280, height: 1440 },
  pdf: { name: "one-page PDF", width: 794, height: 1123 },
  // One theme in the list, and one theme in full.
  themeTile: { width: 640, height: 456 },
  themeSheet: { width: 900, height: 930 },
  // One slide, the first screen of a website, and a deck as five small slides on one board.
  slide: { width: 1280, height: 720 },
  firstScreen: { width: 1280, height: 800 },
  storyBoard: { width: 1280, height: 862 },
};

/** The size a layout is previewed in. */
export const LAYOUT_PREVIEW = {
  landing: "firstScreen",
  deck: "storyBoard",
  pdf: "pdf",
};

/** File names, without ending, in the skill and in the user's folder. */
export const FILE_NAMES = { landing: "website", deck: "deck", pdf: "one-page" };
