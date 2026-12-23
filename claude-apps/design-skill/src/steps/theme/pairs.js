// "This or that": two themes at a time, and the user presses the one they like more.
import { redraw } from "../../events.js";
import { saveState, state } from "../../state.js";
import { LIBRARY } from "../../theme/library.js";
import { themeTile } from "../../theme/kit.js";
import { completeTheme } from "../../theme/theme.js";
import {
  button,
  byId,
  create,
  focusQuietly,
  prefersReducedMotion,
} from "../../ui/dom.js";
import { answerPair, offerThemes, undoAnswer } from "./choose.js";

/** The chosen sample stands out for this long before the next pair. */
const SHOW_ANSWER = 260;
const SIDES = ["a", "b"];
const KEYS = { ArrowLeft: "a", ArrowRight: "b" };

let isShowingAnswer = false;

const saveAndRedraw = () => {
  saveState();
  redraw();
};

export function setUpPairs() {
  addEventListener("keydown", (event) => {
    if (state.view !== "theme" || !state.pairing) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const side = KEYS[event.key];
    if (!side) return;
    event.preventDefault();
    answer(side);
  });
}

/** @returns {import('../workbench/cards.js').Card[]} */
export const pairCards = () =>
  SIDES.map((side) => {
    const theme = completeTheme(LIBRARY[state.pair[side]]);
    return {
      id: side + state.hist.length,
      html: themeTile(theme, state.card),
      hint: "This one",
      label: `I like this one more: ${theme.name}`,
      glow: theme.accent,
      onOpen: () => answer(side),
    };
  });

/** @param {import('../../theme/taste.js').Answer['r']} choice */
function answer(choice) {
  if (!state.pairing || isShowingAnswer) return;
  if (prefersReducedMotion()) {
    goOn(choice);
    return;
  }
  isShowingAnswer = true;
  [...byId("choices").children].forEach((card, i) => {
    const isLiked = choice === "both" || choice === SIDES[i];
    card.classList.add(isLiked ? "won" : "lost");
  });
  setTimeout(() => {
    isShowingAnswer = false;
    goOn(choice);
  }, SHOW_ANSWER);
}

function goOn(choice) {
  if (!state.pairing) return;
  answerPair(choice);
  saveAndRedraw();
  if (!state.pairing) focusQuietly(byId("work-title"));
}

/** The dots that show how far the user is, and the other answers. */
export function drawPairAnswers() {
  const box = byId("pair-answers");
  const isOn = state.view === "theme" && state.pairing;
  box.hidden = !isOn;
  if (!isOn) {
    box.replaceChildren();
    return;
  }

  const count = state.hist.length;
  const undo = button("Back one", () => {
    undoAnswer();
    saveAndRedraw();
  });
  undo.disabled = !count;
  const skip = () => {
    offerThemes();
    saveAndRedraw();
    scrollTo({ top: 0 });
  };

  const active = document.activeElement;
  const focusedLabel = box.contains(active) && active.textContent;
  box.replaceChildren(
    progressDots(count, state.rounds),
    create(
      "div",
      { className: "row" },
      button("Neither", () => answer("none")),
      button("I like both", () => answer("both")),
      undo,
    ),
    button("Skip to the themes", skip, "plain"),
  );
  // Someone who works with the keyboard stays on the same button.
  if (!focusedLabel) return;
  const same = [...box.querySelectorAll("button")].find(
    (other) => other.textContent === focusedLabel && !other.disabled,
  );
  focusQuietly(same);
}

function progressDots(count, total) {
  const dots = Array.from({ length: total }, (_, i) =>
    create("i", { className: i < count ? "done" : i === count ? "now" : "" }),
  );
  const label = `${count + 1} of ${total}`;
  return create(
    "div",
    { className: "pair-progress", role: "img", ariaLabel: label },
    ...dots,
  );
}
