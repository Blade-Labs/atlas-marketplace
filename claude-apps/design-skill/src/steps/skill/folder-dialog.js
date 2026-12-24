// The window where the user chooses the folder their work goes to. It knows nothing about
// Google or Microsoft: it asks a storage, as described in storage/storage.js.
import { knownReason } from "../../storage/save-errors.js";
import { targetIn } from "../../storage/storage.js";
import { byId, focusQuietly } from "../../ui/dom.js";
import { drawFolderView } from "./folder-view.js";

/** @typedef {import('../../storage/storage.js').Storage} Storage */
/** @typedef {import('../../storage/storage.js').Trail} Trail */
/** @typedef {import('./folder-view.js').View} View */

/** @type {View | null} Null while the window is closed. */
let view = null;

const isTop = (trail) => trail.length === 1;

export function setUpFolderDialog() {
  const dialog = byId("folder-dialog");
  byId("folder-close").onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
  byId("folder-retry").onclick = () => openPlace(view.trail);
  byId("folder-save").onclick = () =>
    choose(targetIn(view.trail, view.listing).trail);
  // Back from connecting the storage in another tab.
  addEventListener("focus", () => {
    if (view?.problem) openPlace(view.trail);
  });
}

/**
 * Lets the user choose. Nothing is written here.
 * @param {Storage} storage
 * @param {Trail | null} lastTrail  Where they saved the last time.
 * @returns {Promise<Trail | null>} The folder to fill, which has no id if it is to be made.
 *   Null if the user closed the window.
 */
export async function chooseFolder(storage, lastTrail) {
  const dialog = byId("folder-dialog");
  const closed = new Promise((resolve) => (dialog.onclose = resolve));
  const opened = { storage, chosen: null };
  view = opened;
  dialog.showModal();
  if (lastTrail) openLastPlace(lastTrail);
  else openPlace([storage.top]);
  await closed;
  view = null;
  return opened.chosen;
}

/** @param {Trail} trail */
function choose(trail) {
  view.chosen = trail;
  byId("folder-dialog").close();
}

/** Where the user saved the last time, or the top if that folder is gone. */
async function openLastPlace(trail) {
  const opened = view;
  startReading(trail);
  const isThere = await opened.storage.isStillThere(trail).catch(() => false);
  if (isShowing(opened, trail))
    openPlace(isThere ? trail : [opened.storage.top]);
}

/** @param {Trail} trail */
async function openPlace(trail) {
  const opened = view;
  const { storage } = opened;
  startReading(trail);
  try {
    const [listing, found] = await Promise.all([
      storage.list(trail.at(-1)),
      isTop(trail) ? storage.findMyAtlas().catch(() => []) : [],
    ]);
    if (!isShowing(opened, trail)) return;
    Object.assign(opened, { listing, found });
  } catch (error) {
    if (!isShowing(opened, trail)) return;
    opened.problem =
      knownReason(error, storage) ||
      `${storage.name} could not show what is in this folder.`;
  }
  draw();
}

function startReading(trail) {
  Object.assign(view, { trail, listing: null, found: [], problem: "" });
  draw();
  // The button that was pressed is gone. A screen reader says where the user is now.
  focusQuietly(byId("folder-trail").querySelector("[aria-current]"));
}

/** The user may have gone on, or closed the window, while a folder was read. */
const isShowing = (opened, trail) => view === opened && opened.trail === trail;

const draw = () => drawFolderView(view, { openPlace, choose });
