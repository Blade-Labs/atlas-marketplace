// The step where the user finds a theme: colours, lettering and shapes.
import { runningJob } from "../../claude/jobs.js";
import { redraw } from "../../events.js";
import { FORMATS } from "../../formats.js";
import { saveState, state } from "../../state.js";
import { LIBRARY, libraryTheme } from "../../theme/library.js";
import { themeSheet, themeTile } from "../../theme/kit.js";
import { offerTheme } from "../../theme/theme.js";
import { button } from "../../ui/dom.js";
import { shuffleButton } from "../../ui/icons.js";
import { openViewer } from "../../ui/viewer.js";
import {
  isBlank,
  openLayouts,
  openStep,
  shuffleThemes,
  wishForThemes,
} from "../flow.js";
import { markSkillStale } from "../skill/work.js";
import { MORE_ROUNDS, startPairs } from "./choose.js";
import { pickTheme } from "./mix.js";
import { pairCards } from "./pairs.js";

/** Claude is at work and there is nothing to choose from yet. */
export const isReading = () =>
  !!runningJob("theme") && !state.themes.length && !state.pairing;

/** @type {import('../workbench/view.js').Screen} */
export const themeScreen = {
  keepCards: true,
  mainActionsOnTop: 1,

  title() {
    if (isBlank()) return "Themes";
    if (state.pairing) return "This or that?";
    return isReading() ? "Getting to know you" : "Pick a theme";
  },

  about() {
    if (isBlank()) {
      return `Six of ${LIBRARY.length}. Claude picks the ones that fit your business.`;
    }
    if (state.pairing)
      return "Press the one you like more. Go with your first feeling.";
    if (isReading()) return readingProgress();
    return runningJob("theme")
      ? "Claude is still looking up your website."
      : "Colours, lettering and shapes.";
  },

  cards() {
    if (state.pairing) return pairCards();
    return isBlank()
      ? sampleThemes().map(sampleCard)
      : state.themes.map(themeCard);
  },
  cardFormat: () => "themeTile",

  isReady: () => state.themes.length > 0,

  extraActions() {
    const canShuffle =
      !state.pairing && state.themes.length && !runningJob("theme");
    return canShuffle ? [shuffleButton("Six other themes", shuffleThemes)] : [];
  },

  mainActions() {
    if (!state.theme)
      return [button("Choose for me", chooseForUser, "primary")];
    const { format, layout, html } = state;
    const label = layout[format]
      ? `See it on my ${FORMATS[format].name}`
      : "Next: pick a layout";
    const next = () =>
      layout[format] && html[format] ? openStep("design") : openLayouts();
    return [button(label, next, "primary")];
  },

  moreActions: () => [button("Compare three more pairs", comparePairsAgain)],

  canComment: () => state.pairing || state.themes.length > 0,
  commentHint: () =>
    "Say what you like: calmer, bolder, dark blue, more like a good hotel",
  onComment: wishForThemes,
};

function readingProgress() {
  if (state.heard.length) return "This is what Claude takes from your words.";
  return state.web?.state === "busy"
    ? state.web.say
    : "Claude is reading what you gave.";
}

/** @returns {import('../workbench/cards.js').Card} */
function themeCard(theme) {
  const isChosen = theme.id === state.pick;
  return {
    id: theme.id,
    html: themeTile(theme, state.card),
    name: theme.name,
    idea: theme.idea,
    badge: theme.best ? theme.tag || "Claude would pick this" : "",
    isChosen,
    isToggle: true,
    glow: theme.accent,
    hint: isChosen ? "Your theme" : "Pick this theme",
    label: `Pick ${theme.name}`,
    onOpen: () => choose(theme),
  };
}

const SAMPLES = [
  "white-green-lime",
  "mist-violet-blue",
  "deep-green-lime",
  "white-cobalt",
  "grey-ink-lime",
];
const SAMPLE_COUNT = 6;
let samples = null;

/** A few themes to look at before the user has said anything. */
function sampleThemes() {
  if (!samples) {
    const themes = [...new Set([...SAMPLES.map(libraryTheme), ...LIBRARY])];
    samples = themes
      .slice(0, SAMPLE_COUNT)
      .map((theme) => ({ ...offerTheme(theme), id: `sample-${theme.id}` }));
  }
  return samples;
}

/** @returns {import('../workbench/cards.js').Card} */
const sampleCard = (theme) => ({
  id: theme.id,
  html: themeTile(theme, state.card),
  name: theme.name,
  isToggle: true,
  glow: theme.accent,
  hint: "Look closer",
  label: `Look at ${theme.name}`,
  onOpen: () =>
    openViewer({
      format: "themeSheet",
      title: theme.name,
      html: themeSheet(theme, state.card),
    }),
});

function choose(theme) {
  pickTheme(theme);
  markSkillStale();
  saveState();
  redraw();
}

function chooseForUser() {
  choose(state.themes.find((theme) => theme.best) || state.themes[0]);
  openLayouts();
}

function comparePairsAgain() {
  startPairs(MORE_ROUNDS);
  if (state.pairing) state.themes = [];
  saveState();
  redraw();
  scrollTo({ top: 0 });
}
