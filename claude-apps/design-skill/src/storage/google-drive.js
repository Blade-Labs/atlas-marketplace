// The user's own Google Drive.
import {
  CONNECTOR,
  TOP_ID,
  is,
  search,
  searchOwnFolders,
} from "./google-drive-search.js";
import { openGoogleDriveFolder } from "./google-drive-folder.js";
import { looksLikeAtlas, MY_ATLAS, UNKNOWN_PLACES } from "./storage.js";

/** The connector is there, but does not understand the question. */
const isNotUnderstood = (error) =>
  ["tool_error", "bad_request"].includes(error?.code);

const placeOf = ({ id, name, link }) => ({ id, name, link });

/** @type {import('./storage.js').Storage} */
export const googleDrive = {
  name: "Google Drive",
  connector: CONNECTOR,
  top: { id: TOP_ID, name: "My Drive" },
  linkHost: /^drive\.google\.com$/,

  async list(place) {
    const isTop = place.id === TOP_ID;
    try {
      const { folders, isPartial } = await searchOwnFolders(
        is("parentId", place.id),
      );
      const inside = folders.filter(
        ({ parent }) => isTop || parent === place.id,
      );
      const names = inside.map(({ name }) => name);
      if (names.includes("sources")) {
        const rules = await search(
          is("title", "AGENTS.md"),
          is("parentId", place.id),
        );
        names.push(...rules.items.map(({ name }) => name));
      }
      return {
        folders: inside.map(placeOf),
        isAtlas: looksLikeAtlas(names),
        isPartial,
      };
    } catch (error) {
      if (!isTop || !isNotUnderstood(error)) throw error;
      return { folders: [], isAtlas: false, isUnknown: true };
    }
  },

  async findMyAtlas() {
    const named = await searchOwnFolders(is("title", MY_ATLAS));
    const found = named.folders.filter(({ name }) => name === MY_ATLAS);
    if (!found.length) return [];
    // No question gives the folders above one, but those at the top can be named.
    const top = await searchOwnFolders(is("parentId", TOP_ID)).catch(() => ({
      folders: [],
    }));
    const above = ({ id, parent }) => {
      if (top.folders.some((folder) => folder.id === id)) return [];
      const known = top.folders.find((folder) => folder.id === parent);
      return known ? [placeOf(known)] : [UNKNOWN_PLACES];
    };
    return found.map((folder) => [
      googleDrive.top,
      ...above(folder),
      placeOf(folder),
    ]);
  },

  /** A folder in the bin is not found. */
  async isStillThere(trail) {
    const { id, name } = trail.at(-1);
    const { folders } = await searchOwnFolders(is("title", name));
    return folders.some((folder) => folder.id === id);
  },

  open: openGoogleDriveFolder,
};
