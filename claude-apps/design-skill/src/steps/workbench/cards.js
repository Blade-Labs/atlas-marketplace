// The cards on the steps for theme, layout and design: a picture to press, a name and a reason.
import { byId, create } from "../../ui/dom.js";
import {
  createPreview,
  openLabel,
  showDesign,
  waitingNote,
} from "../../ui/preview-frame.js";

/**
 * One card. What it means to open or choose it is up to the step it belongs to.
 * @typedef {object} Card
 * @property {string} id
 * @property {string} html         What the picture shows, or '' while there is nothing yet.
 * @property {string} [name]
 * @property {string} [idea]       One line under the name.
 * @property {string} [badge]      Set on the card that Claude would take.
 * @property {boolean} [isChosen]
 * @property {string} [glow]       The colour around a chosen card.
 * @property {string} [hint]       Appears on the picture when the user points at it.
 * @property {string} [label]      For screen readers, if the name is not enough.
 * @property {boolean} [isToggle]  Pressing the picture chooses it.
 * @property {boolean} [hasOpenLabel]
 * @property {string} [waiting]    What to say while there is no picture.
 * @property {boolean} [isIdle]    Nobody is working on it.
 * @property {boolean} [isStopped] It was started, but there is nothing to wait for any more.
 * @property {() => void} onOpen   The picture was pressed.
 * @property {HTMLButtonElement} [action]
 */

let drawnCards = "";
/** The HTML that each picture shows, so nothing is drawn twice. */
const shownHtml = new WeakMap();

/**
 * @param {Card[]} cards
 * @param {object} options
 * @param {string} options.set       Another name means other cards: none are used again then.
 * @param {string} options.format    The size of the pictures, from FORMATS.
 * @param {string} options.fallbackName
 * @param {boolean} [options.keepCards]  Cards with the same id stay on the page, with their picture.
 */
export function drawCards(
  cards,
  { set, format, fallbackName, keepCards = true },
) {
  const list = byId("choices");
  list.hidden = !cards.length;
  list.style.setProperty("--count", cards.length);
  const key = [set, ...cards.map(({ id }) => id)].join();
  if (drawnCards !== key) {
    drawnCards = key;
    const old = new Map(
      [...list.children].map((card) => [card.dataset.choice, card]),
    );
    list.replaceChildren(
      ...cards.map(({ id, name }) => {
        const existing = keepCards && old.get(id);
        const canStay = existing && existing.dataset.format === format;
        return canStay
          ? existing
          : createCard(id, format, name || fallbackName);
      }),
    );
  }
  cards.forEach((card, i) => updateCard(list.children[i], card));
}

function createCard(id, format, name) {
  const caption = create(
    "div",
    { className: "caption" },
    create("h3"),
    create("p"),
  );
  const card = create(
    "article",
    { className: "choice" },
    createPreview(format, name),
    caption,
    create("div", { className: "row" }),
  );
  card.dataset.choice = id;
  card.dataset.format = format;
  return card;
}

/** @param {HTMLElement} element @param {Card} card */
function updateCard(element, card) {
  const { name, badge, idea, label, action } = card;
  element.classList.toggle("on", !!card.isChosen);
  element.style.setProperty("--glow", card.glow || "");

  const preview = element.querySelector(".preview");
  updateHint(preview, card.hint);
  updatePicture(preview, card);
  preview.onclick = card.onOpen;
  if (label) preview.ariaLabel = label;
  if (card.isToggle) preview.ariaPressed = String(!!card.isChosen);

  const caption = element.querySelector(".caption");
  caption.hidden = !name;
  caption
    .querySelector("h3")
    .replaceChildren(
      name || "",
      ...(badge
        ? [create("span", { className: "badge", textContent: badge })]
        : []),
    );
  caption.querySelector("p").textContent = idea || "";

  const row = element.lastElementChild;
  row.replaceChildren(...(action ? [action] : []));
  row.hidden = !action;
}

function updateHint(preview, text = "") {
  let hint = preview.querySelector(".hint");
  if (!hint) {
    hint = create("span", { className: "hint", ariaHidden: "true" });
    preview.append(hint);
  }
  hint.textContent = text;
  hint.hidden = !text;
}

/** @param {Card} card */
function updatePicture(
  preview,
  { html, waiting, isIdle, isStopped, hasOpenLabel },
) {
  preview.classList.toggle("idle", !!isIdle);
  if (html) {
    if (shownHtml.get(preview) === html) return;
    shownHtml.set(preview, html);
    showDesign(preview, html);
    preview.querySelector(".open-label")?.remove();
    if (hasOpenLabel) preview.append(openLabel());
    return;
  }

  shownHtml.delete(preview);
  preview.querySelector(".open-label")?.remove();
  const note = preview.querySelector(".waiting");
  // A design that is being made again stays to be seen until the new one appears.
  if (!note && !preview.querySelector("iframe"))
    preview.append(waitingNote(waiting));
  if (note && note.firstChild.textContent !== waiting)
    note.replaceWith(waitingNote(waiting));
  if (isIdle || isStopped) preview.querySelector(".progress")?.remove();
}
