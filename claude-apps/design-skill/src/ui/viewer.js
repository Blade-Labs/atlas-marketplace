// Shows one design at full size. In a finished design the user can point at a part.
import { FORMATS } from "../formats.js";
import { emit } from "../events.js";
import { byId, create } from "./dom.js";
import { createFrame } from "./preview-frame.js";

/**
 * @typedef {object} Shown
 * @property {string} format
 * @property {string} title
 * @property {string} html
 * @property {(part: {label: string, html: string}) => void} [onPoint]  With it, pressing a part
 *   of the design picks that part.
 */

/** @type {Shown | null} */
let shown = null;

const dialog = () => byId("viewer");
export const isViewerOpen = () => dialog().open;
export const closeViewer = () => isViewerOpen() && dialog().close();

/** @param {Shown} design */
export function openViewer(design) {
  if (!design.html) return;
  shown = design;
  byId("viewer-title").textContent = design.title;
  byId("viewer-hint").hidden = byId("viewer-try").hidden = !design.onPoint;
  setTrying(false);
  if (!isViewerOpen()) dialog().showModal();
  emit("viewer");
  drawStage();
}

/** Connects the buttons of the dialog. */
export function setUpViewer() {
  addEventListener("resize", () => isViewerOpen() && drawStage());
  byId("viewer-close").onclick = closeViewer;
  byId("viewer-try").onclick = () => {
    const isTrying = !byId("viewer-stage").classList.contains("trying");
    setTrying(isTrying);
    byId("viewer-hint").hidden = isTrying;
  };
  dialog().onclose = () => {
    shown = null;
    byId("viewer-stage").replaceChildren();
    // The line for a comment stood in here and goes back to its step.
    emit("viewer");
  };
}

/** Trying it like a visitor: the sheet for pointing is out of the way, so buttons answer. */
function setTrying(isTrying) {
  byId("viewer-stage").classList.toggle("trying", isTrying);
  byId("viewer-try").textContent = isTrying
    ? "Back to pointing"
    : "Try it like a visitor";
}

function drawStage() {
  if (!shown) return;
  const { format, html, onPoint } = shown;
  const stage = byId("viewer-stage");
  const { width } = FORMATS[format];
  // A website takes the width of the window. Everything else has a fixed size and is scaled.
  const isFluid = format === "landing";
  const scale = isFluid ? 1 : Math.min(1.25, stage.clientWidth / width);
  const frameWidth = isFluid ? stage.clientWidth : width;
  const frame = createFrame(
    html,
    frameWidth,
    stage.clientHeight / scale,
    !!onPoint,
  );
  const left = Math.max(0, (stage.clientWidth - frameWidth * scale) / 2);
  frame.style.transform = `scale(${scale})`;
  frame.style.left = `${left}px`;
  stage.replaceChildren(frame);
  if (onPoint) frame.onload = () => addPointingSheet(frame, scale, onPoint);
}

/**
 * The design is laid out in full under a clear sheet. Pressing the sheet finds the part
 * beneath. The design itself still runs no scripts.
 */
function addPointingSheet(frame, scale, onPoint) {
  const page = frame.contentDocument;
  if (!page?.body) return;
  const height = Math.max(
    page.documentElement.scrollHeight,
    page.body.scrollHeight,
  );
  frame.style.height = `${height}px`;

  const hovered = create("span", { className: "mark", hidden: true });
  const picked = create("span", { className: "mark picked", hidden: true });
  const sheet = create("div", { className: "sheet" }, picked, hovered);
  sheet.style.cssText = `left:${frame.style.left};width:${frame.offsetWidth * scale}px;height:${height * scale}px`;
  byId("viewer-stage").append(sheet);

  const partUnder = (event) => {
    const corner = sheet.getBoundingClientRect();
    const x = (event.clientX - corner.left) / scale;
    const y = (event.clientY - corner.top) / scale;
    return wholePart(page.elementFromPoint(x, y), page);
  };
  const outline = (mark, part) => {
    const box = part.getBoundingClientRect();
    mark.hidden = false;
    mark.style.cssText = `left:${box.left * scale - 4}px;top:${box.top * scale - 4}px;width:${box.width * scale + 8}px;height:${box.height * scale + 8}px`;
  };

  sheet.onpointermove = (event) => {
    if (event.pointerType === "touch") return;
    const part = partUnder(event);
    if (part) outline(hovered, part);
    else hovered.hidden = true;
  };
  sheet.onpointerleave = () => (hovered.hidden = true);
  sheet.onclick = (event) => {
    const part = partUnder(event);
    if (!part) return;
    outline(picked, part);
    hovered.hidden = true;
    onPoint(describePart(part));
    emit("viewer");
  };
}

/** From the element under the pointer to something a person would call a part. */
function wholePart(element, page) {
  if (!element || element === page.body || element === page.documentElement)
    return null;
  let part = element.closest("svg") || element;
  const isTiny = () => part.offsetHeight < 26 && part.offsetWidth < 60;
  while (part.parentElement && part.parentElement !== page.body && isTiny()) {
    part = part.parentElement;
  }
  return part;
}

/** The part in words for the user, and as HTML for Claude. */
function describePart(part) {
  const text = (part.innerText || part.textContent || "")
    .replace(/\s+/g, " ")
    .trim();
  const short = text.length > 44 ? `${text.slice(0, 42)}…` : text;
  return {
    label: short || "this picture",
    html: part.outerHTML.replace(/ src=.data:[^ >]*/g, "").slice(0, 900),
  };
}
