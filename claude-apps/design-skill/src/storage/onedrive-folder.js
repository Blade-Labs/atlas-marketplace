// Writes into one folder of the user's OneDrive.
import { splitPath, toBase64, withEnding } from "../export/paths.js";
import { call, readFolder } from "./onedrive-read.js";

const isSameName = (one, other) => one.toLowerCase() === other.toLowerCase();

/** Paths are inside the folder, and '' is the folder itself. */
export class OneDriveFolder {
  #drive;
  #place;
  #parentId;
  /** The ids of folders, by path. */
  #ids = new Map();
  /** What was in a folder when it was first looked at, by path. */
  #contents = new Map();

  /** @param {string} drive @param {import('./storage.js').Trail} trail */
  constructor(drive, trail) {
    this.#drive = drive;
    this.#place = trail.at(-1);
    this.#parentId = trail.at(-2).id;
    if (this.#place.id) this.#ids.set("", this.#place.id);
  }

  place() {
    return this.#place;
  }

  async freeName(parent, name) {
    const items = await this.#list(parent);
    const isTaken = (wanted) =>
      items.some((item) => isSameName(item.name, wanted));
    let free = name;
    for (let number = 2; isTaken(free); number++)
      free = withEnding(name, number);
    return free;
  }

  async isSurelyMissing(path) {
    const [parent, name] = splitPath(path);
    const items = await this.#list(parent);
    return !items.some((item) => isSameName(item.name, name));
  }

  async upload(path, content) {
    const [parent, filename] = splitPath(path);
    const data =
      content instanceof Blob
        ? { contentBase64: await toBase64(content) }
        : { content };
    await call("sharepoint_upload_file", {
      driveId: this.#drive,
      filename,
      ...data,
      parentItemId: await this.#idOf(parent),
      conflictBehavior: "fail",
    });
  }

  async #list(path) {
    if (!this.#contents.has(path)) {
      const { items } = await readFolder(this.#drive, await this.#idOf(path));
      this.#contents.set(path, items);
    }
    return this.#contents.get(path);
  }

  /** The id of a folder. It and the folders above it are made if they are not there. */
  async #idOf(path) {
    if (!this.#ids.has(path)) this.#ids.set(path, await this.#findOrMake(path));
    return this.#ids.get(path);
  }

  async #findOrMake(path) {
    if (!path) {
      this.#place = {
        ...this.#place,
        ...(await this.#folder(this.#parentId, this.#place.name)),
      };
      return this.#place.id;
    }
    const [parent, name] = splitPath(path);
    return (await this.#folder(await this.#idOf(parent), name)).id;
  }

  async #folder(parentId, name) {
    const find = async () => {
      const { items } = await readFolder(this.#drive, parentId);
      return items.find((item) => item.isFolder && isSameName(item.name, name))
        ?.id;
    };
    const existing = await find();
    if (existing) return { id: existing };
    const { payload } = await call("sharepoint_create_folder", {
      driveId: this.#drive,
      name,
      ...(parentId ? { parentItemId: parentId } : {}),
    });
    const id = payload?.id || (await find());
    if (!id)
      throw {
        code: "tool_error",
        message: "The new folder could not be found.",
      };
    return { id, link: payload?.webUrl };
  }
}
