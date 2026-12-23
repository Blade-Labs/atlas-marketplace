// From Claude's list of themes to the few the user sees: "this or that", then six to pick from.
import { state } from "../../state.js";
import {
  LIBRARY,
  isInLibrary,
  libraryTheme,
  positionOf,
} from "../../theme/library.js";
import { finalists, leanings, nextPair } from "../../theme/taste.js";
import { offerTheme, withBrandColour } from "../../theme/theme.js";

/** Pairs shown at first, and when the user asks for more. */
export const FIRST_ROUNDS = 5;
export const MORE_ROUNDS = 3;

/** Positions in the library of the themes that may still be shown. */
const openThemes = () =>
  state.list
    .filter(({ id }) => !state.seen.includes(id))
    .map(({ id }) => positionOf(id));

export function startPairs(rounds) {
  state.rounds = state.hist.length + rounds;
  state.pair = nextPair(state.hist, openThemes());
  state.pairing = !!state.pair;
  if (!state.pair) offerThemes();
}

/** @param {import('../../theme/taste.js').Answer['r']} answer */
export function answerPair(answer) {
  state.hist.push({ ...state.pair, r: answer });
  const isLast = state.hist.length >= state.rounds;
  state.pair = isLast ? null : nextPair(state.hist, openThemes());
  if (!state.pair) offerThemes();
}

export function undoAnswer() {
  const { a, b } = state.hist.pop();
  state.pair = { a, b };
}

/** Ends "this or that" and puts the themes on the page that suit the answers best. */
export function offerThemes() {
  state.pairing = false;
  state.pair = null;
  const isFirstTime = !state.seen.length;
  // The brand's own colour takes one of the six places.
  const count = state.own && !state.themes.length && isFirstTime ? 5 : 6;
  const hasTaste = state.hist.some(({ r }) => r !== "none");

  state.themes = finalists(count, state.hist, openThemes()).map(
    (position, i) => {
      const theme = LIBRARY[position];
      const chosen = state.list.find(({ id }) => id === theme.id);
      return offerTheme({
        ...theme,
        name: chosen.name || theme.name,
        idea: chosen.idea,
        best: hasTaste ? i === 0 : chosen.best,
        tag: hasTaste ? "Closest to your picks" : "Claude would pick this",
      });
    },
  );
  if (state.themes[0] && !state.themes.some((theme) => theme.best))
    state.themes[0].best = true;
  if (state.own && isFirstTime) {
    const { base, hex } = state.own;
    state.themes.unshift(
      offerTheme({
        ...withBrandColour(libraryTheme(base), hex),
        name: "Your own colour",
        idea: "Your brand colour, in a clean and complete theme",
      }),
    );
  }
  state.lean = leanings(state.hist);
  state.pick = null;
  if (!state.layout[state.format]) state.theme = null;
}

/** Remembers that the themes on the page were not chosen. @param {string} [wish] */
export function putThemesAside(wish) {
  for (const theme of state.themes) {
    state.themesOut.push(theme.name);
    if (theme.lib) state.seen.push(theme.lib);
  }
  if (wish) state.asked.push(`Themes: ${wish}`);
}

/** Shows six others from the list Claude already made. False if too few of them are left. */
export function offerOtherThemes() {
  const isShown = (id) => state.themes.some((theme) => theme.lib === id);
  const left = state.list.filter(
    ({ id }) => !state.seen.includes(id) && !isShown(id),
  );
  if (left.length < 4) return false;
  putThemesAside();
  state.themes = [];
  offerThemes();
  return true;
}

/** Everything may be shown again once nearly all of the library has been seen. */
export function forgetSeenIfFewLeft() {
  if (LIBRARY.length - state.seen.length < 14) state.seen = [];
}

/** Adds a theme from Claude's answer to the list. False if it is unknown or already there. */
export function addToList({ id, name, idea }) {
  const isKnown =
    state.seen.includes(id) || state.list.some((theme) => theme.id === id);
  if (!isInLibrary(id) || isKnown) return false;
  state.list.push({
    id,
    name: name ? String(name).slice(0, 40) : "",
    idea: String(idea || ""),
    best: !state.list.length,
  });
  return true;
}
