// The step where the user watches the design being made, and says what to change.
import { runningJob } from "../../claude/jobs.js";
import { redraw } from "../../events.js";
import { FORMATS, PIECES } from "../../formats.js";
import { currentLayouts, saveState, session, state } from "../../state.js";
import { dressed } from "../../theme/shown.js";
import { button, byId, focusQuietly } from "../../ui/dom.js";
import { openViewer } from "../../ui/viewer.js";
import {
  isBlank,
  openLayouts,
  openSkill,
  openStep,
  requestChange,
} from "../flow.js";
import { pieceButtons } from "../piece-buttons.js";
import { DESIGN_CARD, undoChange } from "./work.js";

const isRunning = () => !!runningJob("design");
const pieceName = () => FORMATS[state.format].name;
const making = () => session.making[state.format];

/** The finished design, or the one that Claude is checking. */
function shownHtml() {
  const { step, html } = making() || {};
  const design = state.html[state.format] || (step === "check" ? html : "");
  return design ? dressed(design) : "";
}

/** @type {import('../workbench/view.js').Screen} */
export const designScreen = {
  mainActionsOnTop: 2,

  title() {
    if (isBlank()) return `Your ${pieceName()}`;
    if (!isRunning()) {
      return state.html[state.format]
        ? `Your ${pieceName()}`
        : `Your ${pieceName()} will be here`;
    }
    if (making()?.quick) return "Making your change";
    return making()?.step === "check"
      ? "Checking its own work"
      : `Designing your ${pieceName()}`;
  },

  about() {
    if (isBlank()) {
      return "Claude draws it here while you watch, in your theme and your layout.";
    }
    if (isRunning()) return progress();
    if (state.html[state.format]) return madeOf();
    return currentLayouts().some((layout) => layout.html)
      ? "Pick a layout, and Claude starts to draw it."
      : "Claude draws it when you have picked a layout. Those are on their way.";
  },

  cards() {
    const html = shownHtml();
    return [
      {
        id: DESIGN_CARD,
        html,
        hint: html ? "Open full size" : "",
        hasOpenLabel: true,
        glow: state.theme?.accent,
        waiting: isRunning() ? "Drawing…" : "Not started yet",
        isIdle: !isRunning() && !html,
        onOpen: () => open(html),
      },
    ];
  },
  cardFormat: () => state.format,

  isReady: () => !isRunning() && !!state.html[state.format],

  extraActions() {
    if (isRunning() || state.html[state.format]) return [];
    const label = currentLayouts().length ? "Pick a layout" : "See the layouts";
    return [button(label, () => openStep("layout"), "primary")];
  },

  mainActions: () => [
    button("Finish: take it with my skill", openSkill, "primary"),
    ...pieceButtons(state.format, byId("piece-message")),
    ...PIECES.filter((piece) => piece !== state.format).map(otherPieceButton),
    ...(state.before[state.format]
      ? [button("Undo the last change", undo)]
      : []),
  ],

  moreActions: () => [],

  canComment: () => !!state.html[state.format],
  commentHint: () =>
    session.part
      ? "What should be different here?"
      : "Say what to change: show the price higher up, a shorter headline, a darker look",
  onComment: requestChange,
  onPointAtPart: () => open(shownHtml()),
};

function progress() {
  const lastSeen = making()?.seen.at(-1);
  if (making()?.quick) {
    return (
      lastSeen || "Claude is working on it. You see each change as it lands."
    );
  }
  if (making()?.step === "check") {
    return lastSeen
      ? `Repairing: ${lastSeen}`
      : "Claude is looking at it with fresh eyes.";
  }
  return "Watch it being made, or look at Your skill meanwhile. It takes a few minutes.";
}

/** Which theme and layout it is, and what was changed last. */
function madeOf() {
  const { theme, layout, format, told } = state;
  const changes =
    told?.map((change) => `${change.replace(/[.\s]+$/, "")}.`) || [];
  return (
    `${theme?.name}, ${layout[format]?.name.toLowerCase()}.` +
    (changes.length ? ` Changed: ${changes.join(" ")}` : "")
  );
}

/** Opens it in full. Once it is finished, the user can point at a part to talk about it. */
function open(html) {
  const pickPart = (part) => {
    session.part = part;
    focusQuietly(byId("comment"));
  };
  openViewer({
    format: state.format,
    title: `Your ${pieceName()}`,
    html,
    onPoint: isRunning() ? undefined : pickPart,
  });
}

function otherPieceButton(piece) {
  const { name } = FORMATS[piece];
  const isMade = !!state.html[piece];
  return button(isMade ? `Open my ${name}` : `Make a ${name} too`, () => {
    state.format = piece;
    if (isMade) openStep("design");
    else openLayouts();
  });
}

function undo() {
  undoChange(state.format);
  saveState();
  redraw();
}
