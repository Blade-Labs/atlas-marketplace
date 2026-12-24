// Everything the app knows. `state` is saved in the browser after each step,
// `session` lasts until the page is closed.
import { cleanHtml } from "./clean-html.js";
import { oneLine } from "./text.js";

/** Users have work saved under this name and in this shape: change neither without a migration. */
const STORAGE_KEY = "design-skill-2";

/**
 * @typedef {object} Layout
 * @property {string} id
 * @property {string} name
 * @property {string} idea   When it is the best choice, shown to the user.
 * @property {boolean} best  Claude's own pick.
 * @property {string} spec   The plan for the designer, not shown.
 * @property {string} html   The preview, empty until it is drawn.
 * @property {boolean} busy
 * @property {boolean} [failed]
 * @property {boolean} [skipped]  Stopped by the user before it was drawn.
 */

/**
 * What is saved. Maps by piece have 'landing', 'deck' and 'pdf' as keys.
 * @typedef {object} State
 * @property {'start' | 'theme' | 'layout' | 'design' | 'skill'} view
 * @property {string} brief    What the user wrote about the business.
 * @property {import('./formats.js').Piece} format
 * @property {string} about    One sentence by Claude about the business.
 * @property {string} job      What a visitor comes to do.
 * @property {string[]} [views]  True views of the product that can be drawn.
 * @property {string} site     What a web search found.
 * @property {string} refs     What the user's pictures show.
 * @property {{said: string, means: string}[]} heard  The user's words and what Claude makes of them.
 * @property {string[]} notes  The user's taste, as shown to them.
 * @property {object | null} card  Real words for the theme samples: brand, button, title and so on.
 * @property {{id: string, name: string, idea: string, best: boolean}[]} list  Library themes Claude chose.
 * @property {import('./theme/theme.js').Theme[]} themes  The themes on screen.
 * @property {string | null} pick  The id of the chosen one.
 * @property {import('./theme/theme.js').Theme | null} theme  The chosen one, with the user's own mix.
 * @property {import('./theme/theme.js').Theme} [beforeTheme]  The theme before the last change.
 * @property {string[]} themesOut  Names of themes passed over.
 * @property {string[]} seen   Library ids already shown.
 * @property {import('./theme/taste.js').Answer[]} hist  Answers to "this or that".
 * @property {string[]} lean   Guesses about taste from those answers.
 * @property {{hex: string, base: string} | null} own  The brand's own colour and the theme it suits.
 * @property {boolean} pairing  "This or that" is on.
 * @property {{a: number, b: number} | null} pair
 * @property {number} rounds
 * @property {Record<string, Layout[]>} layouts
 * @property {Record<string, Layout[][]>} shelf  Earlier sets of layouts.
 * @property {Record<string, Layout>} layout  The chosen layout by piece.
 * @property {Record<string, string>} html    The finished design by piece.
 * @property {Record<string, string>} before  The design before the last change.
 * @property {string[]} asked  Changes the user asked for.
 * @property {string[]} told   What Claude says it changed last.
 * @property {import('./logo/clean.js').Logo | null} logo
 * @property {boolean} noLogo  The user removed the logo: do not look for one.
 * @property {import('./website/visit.js').Website | null} [web]
 * @property {string} skill    Claude's answer with the two personal files.
 * @property {boolean} stale   The skill is older than the last choice.
 * @property {string} task     What the skill was last tried on.
 * @property {string} trial    The result of that.
 * @property {Record<string, import('./storage/storage.js').Trail>} savedIn
 *   The folder My Atlas that was used last, by storage.
 */

/** @returns {State} */
const emptyState = () => ({
  view: "start",
  brief: "",
  format: "landing",
  about: "",
  job: "",
  site: "",
  refs: "",
  heard: [],
  notes: [],
  card: null,
  themes: [],
  pick: null,
  theme: null,
  themesOut: [],
  list: [],
  seen: [],
  hist: [],
  lean: [],
  own: null,
  told: [],
  logo: null,
  noLogo: false,
  pairing: false,
  pair: null,
  rounds: 0,
  layouts: {},
  shelf: {},
  layout: {},
  html: {},
  before: {},
  asked: [],
  skill: "",
  stale: false,
  task: "",
  trial: "",
  savedIn: {},
});

/** @type {State} */
export let state = repair(load());

/** What is not saved. */
export const session = {
  /** @type {File[]} Pictures of the user's current look, at most four. */
  screenshots: [],
  /** @type {File | null} The one of them that was taken from the website. */
  websiteScreenshot: null,
  /** What stands in the website field. */
  typedWebsite: "",
  /**
   * How far a design is, by piece.
   * @type {Record<string, {step?: 'draw' | 'check', quick?: boolean, seen: string[], html?: string} | null>}
   */
  making: {},
  /** @type {{label: string, html: string} | null} The part of a design the user points at. */
  part: null,
  /** The skill while Claude is still writing it. */
  skillDraft: "",
  /** The file open in the skill reader, and whether the user chose it. */
  openFile: "SKILL.md",
  openFileChosen: false,
};

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage is full or not allowed. The work goes on, it is only not kept.
  }
}

/** Starts over with other values. Work that still runs for the old state notices by comparing. */
export function replaceState(values) {
  state = { ...emptyState(), ...values };
}

let lastId = Date.now();
/** A new id such as "t1700000000000". */
export const nextId = (prefix) => prefix + lastId++;

/** The name of the business, or a stand-in for it. */
export const brandName = () => oneLine(state.card?.brand || "My business");

/** The layouts of the piece in hand. */
export const currentLayouts = () => state.layouts[state.format] || [];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.themes) return { ...emptyState(), ...saved };
  } catch {
    // Nothing saved, or not readable: start fresh.
  }
  return emptyState();
}

/** The page may have been closed in the middle of something. Go back to the last finished step. */
function repair(saved) {
  const hasDrawnLayout = () =>
    saved.layouts[saved.format]?.some((layout) => layout.html);
  // Designs were not always cleaned before they were saved.
  for (const designs of [saved.html, saved.before]) {
    for (const piece of Object.keys(designs))
      designs[piece] = cleanHtml(designs[piece] || "");
  }
  if (saved.view === "theme" && !saved.themes.length && !saved.pairing)
    saved.view = "start";
  if (saved.view === "design" && !saved.html[saved.format]) {
    saved.view = hasDrawnLayout() ? "layout" : "theme";
  }
  if (saved.view === "layout" && !hasDrawnLayout()) saved.view = "theme";
  // An older version kept the skill in another form. It is written again.
  if (saved.skill && !/^=== brand\.md/m.test(saved.skill)) saved.skill = "";
  if (saved.view === "skill" && !saved.skill) {
    saved.view = saved.html[saved.format] ? "design" : "start";
  }
  for (const [format, layouts] of Object.entries(saved.layouts)) {
    for (const layout of layouts) layout.busy = false;
    if (layouts.some((layout) => layout.html)) continue;
    const earlier = saved.shelf[format]?.pop();
    if (earlier) saved.layouts[format] = earlier;
    else {
      delete saved.layouts[format];
      if (!saved.html[format]) delete saved.layout[format];
    }
  }
  return saved;
}
