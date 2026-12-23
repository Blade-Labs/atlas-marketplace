// The steps for theme, layout and design look alike: a title, cards, buttons to go on and a
// line for the user's own words. Each step says what goes into them with a Screen.
import { runningJob } from "../../claude/jobs.js";
import { FORMATS } from "../../formats.js";
import { state } from "../../state.js";
import { button, byId } from "../../ui/dom.js";
import { fitAll } from "../../ui/fit.js";
import { designScreen } from "../design/screen.js";
import { isBlank, openStart } from "../flow.js";
import { layoutScreen } from "../layout/screen.js";
import { drawHeard } from "../theme/heard.js";
import { drawMix } from "../theme/mix-panel.js";
import { drawPairAnswers } from "../theme/pairs.js";
import { themeScreen } from "../theme/screen.js";
import { drawTaste } from "../theme/taste-notes.js";
import { drawCards } from "./cards.js";
import { drawComment, setUpComment } from "./comment.js";
import { drawLogoButton, setUpLogoButton } from "./logo-button.js";

/**
 * What one step puts on the page.
 * @typedef {object} Screen
 * @property {() => string} title
 * @property {() => string} about           One line under the title.
 * @property {() => import('./cards.js').Card[]} cards
 * @property {() => string} cardFormat      The size of the pictures, from FORMATS.
 * @property {boolean} [keepCards]          Cards that are still there keep their picture.
 * @property {() => boolean} isReady        The user can go on from here.
 * @property {() => HTMLElement[]} extraActions  Beside the title, such as "Shuffle".
 * @property {() => HTMLElement[]} mainActions   What to do next, the most important first.
 * @property {number} mainActionsOnTop      How many of these stand beside the title.
 * @property {() => HTMLElement[]} moreActions   At the side, below.
 * @property {() => boolean} canComment
 * @property {() => string} commentHint
 * @property {(words: string) => void} onComment
 * @property {() => void} [onPointAtPart]   Lets the user point at a part of the design.
 */

/** @type {Record<string, Screen>} */
const SCREENS = {
  theme: themeScreen,
  layout: layoutScreen,
  design: designScreen,
};

const currentScreen = () => SCREENS[state.view];

export function setUpWorkbench() {
  setUpComment(currentScreen);
  setUpLogoButton();
  byId("stop").onclick = () => runningJob()?.controller.abort();
}

export const drawCurrentComment = () => drawComment(currentScreen());

export function drawWorkbench() {
  const screen = currentScreen();
  byId("work").hidden = !screen;
  drawComment(screen);
  if (!screen) return;

  const { view, format } = state;
  const isPairing = view === "theme" && state.pairing;
  byId("stop").hidden = !runningJob();
  byId("work-title").textContent = screen.title();
  byId("work-about").textContent = screen.about();
  drawLogoButton();
  drawHeard();

  byId("work").classList.toggle("pairing", isPairing);
  byId("choices").className = [view, format, isPairing ? "pair" : ""]
    .join(" ")
    .trim();
  drawCards(screen.cards(), {
    set: view + format,
    format: screen.cardFormat(),
    fallbackName: `your ${FORMATS[format].name}`,
    keepCards: screen.keepCards,
  });
  drawPairAnswers();

  drawActions(screen);
  requestAnimationFrame(fitAll);
}

/** @param {Screen} screen */
function drawActions(screen) {
  const isReady = screen.isReady();
  const main = isReady ? screen.mainActions() : [];
  const onTop = main.slice(0, screen.mainActionsOnTop);
  const below = main.slice(screen.mainActionsOnTop);
  const more = isReady ? screen.moreActions() : [];
  byId("top-actions").replaceChildren(
    ...(isBlank()
      ? [button("Start with your business", openStart, "primary")]
      : [...screen.extraActions(), ...onTop]),
  );
  byId("main-actions").replaceChildren(...below);
  byId("main-actions").hidden = !below.length;
  byId("more-actions").replaceChildren(...more);

  byId("next").hidden = !isReady;
  const hasMix = drawMix();
  byId("mix-panel").hidden = !isReady || !hasMix;
  byId("mix-panel").className = state.view;
  const hasTaste = drawTaste();
  byId("side-panel").hidden = !more.length && !hasTaste;
}
