// The finished pieces at the top of the last step, with their downloads.
import { claude } from "../../claude/connection.js";
import { runningJob } from "../../claude/jobs.js";
import { finishedPieces } from "../../export/skill-files.js";
import { FORMATS } from "../../formats.js";
import { currentLayouts, session, state } from "../../state.js";
import { dressed } from "../../theme/shown.js";
import { button, byId, create, progressBar } from "../../ui/dom.js";
import { createPreview, showDesign } from "../../ui/preview-frame.js";
import { openViewer } from "../../ui/viewer.js";
import { isBlank, openStart, openStep } from "../flow.js";
import { pieceButtons } from "../piece-buttons.js";

const THUMBNAILS = { landing: "firstScreen", deck: "slide", pdf: "pdf" };

/** What the pieces were drawn from, so their pictures are not loaded again each time. */
let drawnFrom = "";

export function drawFinishedPieces() {
  const { format, layouts, html } = state;
  // The piece in hand comes first.
  const pieces = finishedPieces().sort(
    (a, b) => (b === format) - (a === format),
  );
  const designs = pieces.map((piece) => dressed(html[piece]));
  const isDrawing = !!runningJob("design");
  const key = JSON.stringify([
    designs,
    pieces.map((piece) => !!runningJob("design", piece)),
    isDrawing,
    session.making[format]?.step,
    !!claude.downloads,
    !!layouts[format],
    isBlank(),
  ]);
  if (drawnFrom === key) return;
  drawnFrom = key;

  const placeholder = [];
  if (isDrawing && !html[format]) placeholder.push(beingDrawn());
  else if (!isDrawing && !pieces.length) placeholder.push(stillToCome());
  byId("pieces").replaceChildren(
    ...placeholder,
    ...pieces.map((piece, i) => finishedPiece(piece, designs[i], i === 0)),
  );
}

const pieceName = () => FORMATS[state.format].name;

function stillToCome() {
  const label = currentLayouts().length ? "Pick a layout" : "See the layouts";
  return create(
    "div",
    { className: "coming" },
    create("b", { textContent: `Your ${pieceName()} will be here` }),
    isBlank()
      ? button("Start with your business", openStart)
      : button(label, () => openStep("layout")),
  );
}

function beingDrawn() {
  const isChecking = session.making[state.format]?.step === "check";
  const textContent = isChecking
    ? `Claude is checking your ${pieceName()}`
    : `Your ${pieceName()} is being drawn`;
  return create(
    "div",
    { className: "coming" },
    progressBar(),
    create("b", { textContent }),
    button("Watch it", () => openStep("design")),
  );
}

function finishedPiece(piece, html, isFirst) {
  const { name } = FORMATS[piece];
  const preview = createPreview(THUMBNAILS[piece], `your ${name}`);
  preview.onclick = () =>
    openViewer({ format: piece, title: `Your ${name}`, html });
  showDesign(preview, html);
  const message = create("p", { className: "small", role: "status" });
  const buttons = pieceButtons(piece, message, { isMain: isFirst });
  const row = create("div", { className: "row" }, ...buttons);
  return create("div", { className: piece }, preview, row, message);
}
