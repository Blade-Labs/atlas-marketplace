// The step where the user picks one of four layouts.
import { runJob, runningJob } from "../../claude/jobs.js";
import { LAYOUT_PREVIEW } from "../../formats.js";
import { currentLayouts, state } from "../../state.js";
import { dressed, shownTheme } from "../../theme/shown.js";
import { button } from "../../ui/dom.js";
import { shuffleButton } from "../../ui/icons.js";
import { openViewer } from "../../ui/viewer.js";
import {
  isBlank,
  showEarlierLayouts,
  startLayouts,
  useLayout,
} from "../flow.js";
import { drawPreview } from "./work.js";

const isRunning = () => !!runningJob("layout");
const cardFormat = () => LAYOUT_PREVIEW[state.format];
const isDrawn = (layout) => !!layout.html;

/** @type {import('../workbench/view.js').Screen} */
export const layoutScreen = {
  keepCards: true,
  mainActionsOnTop: 1,

  title() {
    if (isBlank()) return "Layouts";
    if (currentLayouts().length) return "Pick a layout";
    return isRunning() ? "Working out the layouts" : "Layouts come next";
  },

  about() {
    if (isBlank())
      return "Claude draws four, made for what your visitors come to do.";
    const hasLayouts = currentLayouts().length > 0;
    if (isRunning())
      return hasLayouts ? "Use one as soon as you like it." : state.job;
    if (hasLayouts) return `Shown in ${shownTheme().name}.`;
    return runningJob("theme")
      ? "Claude starts on them by itself, as soon as it knows what you do."
      : "Press the button to start.";
  },

  cards: () =>
    currentLayouts().length
      ? currentLayouts().map(layoutCard)
      : [1, 2, 3, 4].map(emptyCard),
  cardFormat,

  isReady: () => currentLayouts().some(isDrawn),

  extraActions() {
    const canShuffle = currentLayouts().some(
      (layout) => layout.html || layout.failed,
    );
    if (!canShuffle) return [];
    const shuffle = shuffleButton("Four other layouts", () => startLayouts());
    const hasEarlier = state.shelf[state.format]?.length > 0;
    return hasEarlier
      ? [button("Earlier ones", showEarlierLayouts, "plain"), shuffle]
      : [shuffle];
  },

  mainActions: () =>
    state.layout[state.format] ? [] : [button("Choose for me", chooseForUser)],

  moreActions: () => [],

  canComment: () => currentLayouts().some(isDrawn),
  commentHint: () =>
    "Say what you want: the list from the first with the large preview of the second",
  onComment: startLayouts,
};

/** @returns {import('../workbench/cards.js').Card} */
const emptyCard = (number) => ({
  id: `next${number}`,
  html: "",
  waiting: isRunning() ? "Planning…" : "Comes next",
  isIdle: !isRunning(),
  glow: state.theme?.accent,
  onOpen() {},
});

/** @returns {import('../workbench/cards.js').Card} */
function layoutCard(layout) {
  const { id, name, idea, best, failed, skipped } = layout;
  const html = layout.html && dressed(layout.html);
  const didFail = failed && !skipped;
  return {
    id,
    html,
    name,
    idea: didFail ? "This one did not finish." : idea,
    badge: best ? "Claude would pick this" : "",
    isChosen: state.layout[state.format]?.id === id,
    glow: state.theme?.accent,
    hint: html ? "Open full size" : "",
    waiting: skipped
      ? "Not drawn yet"
      : didFail
        ? "This one did not finish"
        : "Drawing…",
    isStopped: failed,
    action: layoutAction(layout),
    onOpen: () => openViewer({ format: cardFormat(), title: name, html }),
  };
}

/** @param {import('../../state.js').Layout} layout */
function layoutAction(layout) {
  const { format } = state;
  if (layout.html) {
    const chosen = state.layout[format];
    const isChosen = chosen?.id === layout.id;
    const label = isChosen ? "Make it again" : "Use this layout";
    const isMain = isChosen || (!chosen && layout.best);
    return button(label, () => useLayout(layout), isMain ? "primary" : "");
  }
  if (!layout.failed || isRunning()) return undefined;
  const draw = () =>
    runJob(() => drawPreview(format, layout), { slot: `layout:${format}` });
  return button(layout.skipped ? "Draw it" : "Try again", draw);
}

function chooseForUser() {
  const layouts = currentLayouts();
  useLayout(
    layouts.find((layout) => layout.best && layout.html) ||
      layouts.find(isDrawn),
  );
}
