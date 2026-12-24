// The user's own OneDrive.
import { OneDriveFolder } from "./onedrive-folder.js";
import { CONNECTOR, findOwnDrive, readFolder } from "./onedrive-read.js";
import { looksLikeAtlas, MY_ATLAS } from "./storage.js";

/** Looked up again whenever the user starts at the top. */
let ownDrive = null;

/** @type {import('./storage.js').Storage} */
export const oneDrive = {
  name: "OneDrive",
  connector: CONNECTOR,
  /** An empty id stands for the top of a drive. */
  top: { id: "", name: "OneDrive" },
  linkHost: /(^onedrive\.live\.com|^1drv\.ms|\.sharepoint\.com)$/,

  async list({ id }) {
    if (!id || !ownDrive) ownDrive = await findOwnDrive();
    const { items, isPartial } = await readFolder(ownDrive, id);
    return {
      folders: items
        .filter(({ isFolder }) => isFolder)
        .map((item) => ({ id: item.id, name: item.name })),
      isAtlas: looksLikeAtlas(items.map(({ name }) => name)),
      isPartial,
    };
  },

  /** Without a search that finds only the user's own, this looks at the top and nowhere else. */
  async findMyAtlas() {
    const { folders } = await oneDrive.list(oneDrive.top);
    return folders
      .filter(({ name }) => name.toLowerCase() === MY_ATLAS.toLowerCase())
      .map((folder) => [oneDrive.top, folder]);
  },

  async isStillThere(trail) {
    const { folders } = await oneDrive.list(trail.at(-2));
    return folders.some(({ id }) => id === trail.at(-1).id);
  },

  async open(trail) {
    ownDrive = await findOwnDrive();
    return new OneDriveFolder(ownDrive, trail);
  },
};
