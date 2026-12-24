// What a storage of the user can do for this app. Google Drive and OneDrive each do it in their
// own way, and nothing outside this folder knows how.

export const MY_ATLAS = "My Atlas";

/**
 * A folder in the user's storage.
 * @typedef {object} Place
 * @property {string} id    Empty where it is not known.
 * @property {string} name
 * @property {string} [link]  Its page, if the connector gave one.
 */

/** @typedef {Place[]} Trail  From the top of the storage to a folder. */

/**
 * What is in a folder.
 * @typedef {object} Listing
 * @property {Place[]} folders   Only those that belong to the user.
 * @property {boolean} isAtlas   It holds what Atlas keeps in a folder.
 * @property {boolean} [isPartial]   There are more folders than were read.
 * @property {boolean} [isUnknown]   The storage does not say what is in it.
 */

/**
 * The folder My Atlas while it is written. Paths are inside it.
 * @typedef {object} OpenFolder
 * @property {(parent: string, name: string) => Promise<string>} freeName
 *   The name itself, or with another ending if it is taken.
 * @property {(path: string) => Promise<boolean>} isSurelyMissing
 * @property {(path: string, content: string | Blob) => Promise<void>} upload
 * @property {() => Place} place  The folder itself, once something is in it.
 */

/**
 * @typedef {object} Storage
 * @property {string} name
 * @property {string} connector
 * @property {Place} top
 * @property {RegExp} linkHost   Links to other hosts are not shown.
 * @property {(place: Place) => Promise<Listing>} list
 * @property {() => Promise<Trail[]>} findMyAtlas  Folders of that name that belong to the user.
 * @property {(trail: Trail) => Promise<boolean>} isStillThere
 * @property {(trail: Trail) => Promise<OpenFolder>} open
 *   To write in the last folder of the trail. Without an id it is made when the first file comes.
 */

/** Stands for the folders between two others when they are not known. @type {Place} */
export const UNKNOWN_PLACES = { id: "", name: "…" };

/** @param {Trail} trail */
export const pathText = (trail) => trail.map(({ name }) => name).join(" › ");

/** Whether a folder with these names in it is one that Atlas has opened or an app has filled. */
export function looksLikeAtlas(names) {
  const has = (name) => names.includes(name);
  return (
    has(".agents") || has(".atlas") || (has("AGENTS.md") && has("sources"))
  );
}

/**
 * The link to a folder, if it surely leads to the storage.
 * @param {Storage} storage @param {Place} place
 */
export function safeLink({ linkHost }, { link }) {
  try {
    const { protocol, hostname, href } = new URL(link);
    return protocol === "https:" && linkHost.test(hostname) ? href : null;
  } catch {
    return null;
  }
}

/**
 * A trail that was kept in the browser, or null if it cannot be used.
 * @param {Storage} storage @returns {Trail | null}
 */
export function readTrail({ top }, value) {
  const isPlace = (place) =>
    typeof place?.id === "string" && typeof place.name === "string";
  const isTrail =
    Array.isArray(value) &&
    value.length > 1 &&
    value.every(isPlace) &&
    value[0].id === top.id &&
    value.at(-1).id;
  return isTrail ? value : null;
}

const isMyAtlas = ({ name }) => name.toLowerCase() === MY_ATLAS.toLowerCase();

/**
 * Where the work goes if the user saves while they look at a folder. The top of a storage is
 * never filled itself: it holds everything else the user has.
 * @param {Trail} trail @param {Listing} listing
 * @returns {{trail: Trail, isNew: boolean}}
 */
export function targetIn(trail, { folders, isAtlas }) {
  const isTop = trail.length === 1;
  if (!isTop && (isAtlas || isMyAtlas(trail.at(-1))))
    return { trail, isNew: false };
  const inside = folders.find(isMyAtlas);
  return inside
    ? { trail: [...trail, inside], isNew: false }
    : { trail: [...trail, { id: "", name: MY_ATLAS }], isNew: true };
}
