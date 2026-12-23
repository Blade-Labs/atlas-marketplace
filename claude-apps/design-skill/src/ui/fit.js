// Every step fits the screen: the choices get the room that is left, so nothing important has
// to be scrolled to.
import { FORMATS, LAYOUT_PREVIEW } from "../formats.js";
import { runningJob } from "../claude/jobs.js";
import { state } from "../state.js";
import { byId } from "./dom.js";

const GAP = 24;

export function setUpFitting() {
  addEventListener("resize", fitAll);
  const commentDock = new ResizeObserver(() => requestAnimationFrame(fitAll));
  commentDock.observe(byId("comment-dock"));
}

export function fitAll() {
  fitChoices();
  fitPair();
}

const isPairing = () => state.pairing && state.view === "theme";
const topOnPage = (element) => element.getBoundingClientRect().top + scrollY;

/** Themes, layouts and the design on a wide screen. On a small one the styles do it alone. */
function fitChoices() {
  const choices = byId("choices");
  const content = byId("work-content");
  const { view, format } = state;
  const hasChoices = view === "design" || choices.children.length > 0;
  const isOneOfThese =
    ["theme", "layout", "design"].includes(view) && !isPairing();
  if (innerWidth <= 900 || !isOneOfThese || !hasChoices) {
    content.style.maxWidth = "";
    choices.style.removeProperty("--choice-width");
    choices.style.removeProperty("--design-height");
    return;
  }

  const below = byId("comment-form").hidden
    ? 20
    : byId("comment-dock").offsetHeight + 34;
  const room = innerHeight - topOnPage(choices) - below;
  const fullWidth = innerWidth - Math.max(32, innerWidth * 0.1);
  if (view === "design") {
    choices.style.setProperty("--design-height", `${Math.max(340, room)}px`);
    content.style.maxWidth = `${Math.min(1500, fullWidth)}px`;
    return;
  }

  const isTheme = view === "theme";
  const shown = choices.children.length;
  // Layouts appear one by one. The room for all four is kept from the start.
  const count = !isTheme && runningJob() ? Math.max(4, shown) : shown;
  const columns = isTheme ? 3 : format === "pdf" ? count : 2;
  const rows = Math.ceil(count / columns) || 1;
  const { width, height } =
    FORMATS[isTheme ? "themeTile" : LAYOUT_PREVIEW[format]];
  const captionHeight = isTheme ? 58 : 68;
  const lowest = isTheme ? 176 : format === "pdf" ? 300 : 170;
  const rowHeight = Math.max(
    lowest,
    (room - (rows - 1) * GAP - rows * captionHeight) / rows,
  );
  const choiceWidth = Math.floor(
    Math.min(
      (rowHeight * width) / height,
      (fullWidth - (columns - 1) * GAP) / columns,
      isTheme ? 620 : 860,
    ),
  );
  choices.style.setProperty("--choice-width", `${choiceWidth}px`);
  content.style.maxWidth = `${Math.max(860, choiceWidth * columns + (columns - 1) * GAP + 1)}px`;
}

/** The two samples of "this or that". */
function fitPair() {
  if (!isPairing()) return;
  const choices = byId("choices");
  const below =
    byId("pair-answers").offsetHeight + byId("comment-dock").offsetHeight + 64;
  const room = innerHeight - topOnPage(choices) - below;
  choices.style.setProperty(
    "--pair-room",
    `${Math.max(190, Math.min(820, room))}px`,
  );
}
