// What stands in the window for choosing a folder.
import {
  MY_ATLAS,
  pathText,
  safeLink,
  targetIn,
  UNKNOWN_PLACES,
} from "../../storage/storage.js";
import { byId, create } from "../../ui/dom.js";
import { icon } from "../../ui/icons.js";

/** @typedef {import('../../storage/storage.js').Trail} Trail */

/**
 * @typedef {object} View
 * @property {import('../../storage/storage.js').Storage} storage
 * @property {Trail} trail     Where the user is.
 * @property {import('../../storage/storage.js').Listing | null} listing
 *   Null while the folder is read, and if that failed.
 * @property {Trail[]} found   Folders My Atlas that the user already has.
 * @property {string} problem
 * @property {Trail | null} chosen
 */

/** @typedef {{openPlace: (trail: Trail) => void, choose: (trail: Trail) => void}} Actions */

/** @param {View} view @param {Actions} actions */
export function drawFolderView(view, actions) {
  const { storage, trail, listing, problem } = view;
  const target = listing && targetIn(trail, listing);
  byId("folder-title").textContent = `Save to ${storage.name}`;
  drawTrail(trail, actions);

  byId("folder-note").textContent = problem || noteOn(view);
  byId("folder-note").className = problem ? "small error" : "small soft";
  byId("folder-retry").hidden = !problem;
  byId("folder-wait").hidden = !!listing || !!problem;
  drawFound(view, target, actions);
  drawFolders(view, actions);
  byId("folder-scroll").scrollTop = 0;

  byId("folder-goes-to").textContent = target
    ? `Goes to ${pathText(target.trail)}`
    : "";
  const button = byId("folder-save");
  button.disabled = !target;
  button.textContent = target ? whatItDoes(target) : "One moment…";
  byId("folder-end").hidden = !!problem;
}

const whatItDoes = ({ isNew, trail }) =>
  isNew ? `Make ${MY_ATLAS} here` : `Add to ${trail.at(-1).name}`;

function noteOn({ storage, trail, listing }) {
  const { name } = trail.at(-1);
  if (!listing) return `Looking in ${name}…`;
  const count = visibleFolders(listing).length;
  if (listing.isUnknown)
    return `Your folders cannot be shown here. You can save to the top of ${storage.name}.`;
  if (!count) return "No folders of yours in here.";
  if (listing.isPartial) return `The first ${count} folders. There are more.`;
  return count === 1 ? "1 folder" : `${count} folders`;
}

/** Apps keep their own things in folders whose names start with a dot. */
const visibleFolders = ({ folders }) =>
  folders
    .filter(({ name }) => !name.startsWith("."))
    .sort((one, other) =>
      one.name.localeCompare(other.name, undefined, { numeric: true }),
    );

function drawTrail(trail, { openPlace }) {
  byId("folder-trail").replaceChildren(
    ...trail.map((place, i) => {
      if (i === trail.length - 1) {
        const here = create("b", {
          textContent: place.name,
          title: place.name,
          tabIndex: -1,
        });
        here.setAttribute("aria-current", "location");
        return create("li", {}, here);
      }
      if (place.name === UNKNOWN_PLACES.name && !place.id)
        return create("li", { textContent: place.name });
      const button = create("button", {
        type: "button",
        textContent: place.name,
        title: place.name,
        onclick: () => openPlace(trail.slice(0, i + 1)),
      });
      return create("li", {}, button);
    }),
  );
}

/** The user's own folders My Atlas elsewhere. The one the main button names is not repeated. */
function drawFound({ storage, found }, target, { choose }) {
  const others = found.filter(
    (trail) => trail.at(-1).id !== target?.trail.at(-1).id,
  );
  byId("folder-found").hidden = !others.length;
  byId("folder-found-list").replaceChildren(
    ...others.map((trail) => {
      const button = create(
        "button",
        { type: "button", className: "folder-found-one" },
        create("b", { textContent: `Add to ${trail.at(-1).name}` }),
        create("span", { textContent: pathText(trail) }),
      );
      button.onclick = () => choose(trail);
      const link = safeLink(storage, trail.at(-1));
      return create("li", {}, button, ...(link ? [lookInside(link)] : []));
    }),
  );
}

const lookInside = (href) =>
  create("a", {
    href,
    target: "_blank",
    rel: "noopener",
    textContent: "Look inside",
  });

function drawFolders({ trail, listing }, { openPlace }) {
  const folders = listing ? visibleFolders(listing) : [];
  byId("folder-list").replaceChildren(
    ...folders.map((folder) => {
      const button = create(
        "button",
        { type: "button", title: folder.name },
        icon("folder"),
        create("span", { textContent: folder.name }),
      );
      button.onclick = () => openPlace([...trail, folder]);
      return create("li", {}, button);
    }),
  );
}
