// Writes into one folder of the user's Google Drive.
//
// The connector is asked for its own form first, and nothing is written if that form is not
// understood.
import { claude } from "../claude/connection.js";
import { splitPath, toBase64, withEnding } from "../export/paths.js";
import {
  CONNECTOR,
  FOLDER_TYPE,
  TOP_ID,
  fieldsOf,
  is,
  readItems,
  search,
  searchOwnFolders,
} from "./google-drive-search.js";
import { UNKNOWN_FORM } from "./save-errors.js";

const FILE_TYPES = {
  md: "text/markdown",
  html: "text/html",
  css: "text/css",
  pdf: "application/pdf",
  png: "image/png",
  atlasignore: "text/plain",
};
/** Google Drive turns these into nothing else, so they may keep their own type. */
const NEVER_CONVERTED = ["pdf", "png"];

/** @type {import('./storage.js').Storage['open']} */
export async function openGoogleDriveFolder(trail) {
  return new GoogleDriveFolder(trail, await readForm());
}

/** The names of the fields differ between versions of the connector. */
async function readForm() {
  const fields = await fieldsOf("create_file");
  const field = (pattern) => fields.find((name) => pattern.test(name));
  const form = {
    name: field(/^(title|name|file_?name)$/i),
    type: field(/mime/i),
    data: field(/base64/i),
    parent: field(/parent/i),
    keepAsIs: field(/disable.*conver/i),
  };
  if (!form.name || !form.type || !form.data || !form.parent)
    throw UNKNOWN_FORM;
  return form;
}

/** Paths are inside the folder, and '' is the folder itself. */
class GoogleDriveFolder {
  #form;
  #place;
  #parentId;
  /** The ids of folders, by path. */
  #ids = new Map();
  /** Folders made just now. Nothing can be in them yet. */
  #newIds = new Set();

  /** @param {import('./storage.js').Trail} trail */
  constructor(trail, form) {
    this.#form = form;
    this.#place = trail.at(-1);
    this.#parentId = trail.at(-2).id;
    if (this.#place.id) this.#ids.set("", this.#place.id);
  }

  place() {
    return this.#place;
  }

  async freeName(parent, name) {
    const parentId = await this.#idOf(parent);
    if (this.#newIds.has(parentId)) return name;
    const { items } = await search(is("title", name), is("owner", "me"));
    const isTaken = items.some(
      (item) => item.name === name && item.parent === parentId,
    );
    const time = new Date().toTimeString().slice(0, 5).replace(":", "");
    return isTaken ? withEnding(name, time) : name;
  }

  /**
   * Google Drive allows two files of the same name, so a file that may be there is not written.
   * The user's own rules must never get a rival. An answer without a single file from this
   * folder may mean that the question was not understood.
   */
  async isSurelyMissing(path) {
    const [parent, name] = splitPath(path);
    const parentId = await this.#idOf(parent);
    if (this.#newIds.has(parentId)) return true;
    const { items, isPartial } = await search(is("parentId", parentId)).catch(
      () => ({ items: [], isPartial: true }),
    );
    if (isPartial || !items.length) return false;
    const isSame = (item) => item.name.toLowerCase() === name.toLowerCase();
    return items.every((item) => item.parent === parentId && !isSame(item));
  }

  async upload(path, content) {
    const [parent, name] = splitPath(path);
    const parentId = await this.#idOf(parent);
    const ending = name.split(".").pop();
    const mayConvert =
      !this.#form.keepAsIs && !NEVER_CONVERTED.includes(ending);
    const type = mayConvert
      ? "application/octet-stream"
      : FILE_TYPES[ending] || "text/plain";
    const file = content instanceof Blob ? content : new Blob([content]);
    await this.#create(name, type, parentId, await toBase64(file));
  }

  async #idOf(path) {
    if (!this.#ids.has(path)) this.#ids.set(path, await this.#findOrMake(path));
    return this.#ids.get(path);
  }

  async #findOrMake(path) {
    if (!path) {
      const { id, link } = await this.#createFolder(
        this.#place.name,
        this.#parentId,
      );
      this.#place = { ...this.#place, id, link };
      return id;
    }
    const [parent, name] = splitPath(path);
    const parentId = await this.#idOf(parent);
    const existing = await this.#find(name, parentId);
    return existing ?? (await this.#createFolder(name, parentId)).id;
  }

  async #find(name, parentId) {
    if (this.#newIds.has(parentId)) return undefined;
    const { folders } = await searchOwnFolders(is("title", name));
    const named = folders.filter((folder) => folder.name === name);
    if (named.length && !named.some((folder) => folder.parent))
      throw UNKNOWN_FORM;
    return named.find((folder) => folder.parent === parentId)?.id;
  }

  async #createFolder(name, parentId) {
    const folder = await this.#create(name, FOLDER_TYPE, parentId);
    if (!folder?.id) throw UNKNOWN_FORM;
    this.#newIds.add(folder.id);
    return folder;
  }

  async #create(name, type, parentId, data) {
    const form = this.#form;
    const input = { [form.name]: name, [form.type]: type };
    if (data != null) input[form.data] = data;
    if (parentId !== TOP_ID) input[form.parent] = parentId;
    if (form.keepAsIs) input[form.keepAsIs] = true;
    const answer = await claude.connectors.callTool(
      CONNECTOR,
      "create_file",
      input,
    );
    return readItems(answer)[0];
  }
}
