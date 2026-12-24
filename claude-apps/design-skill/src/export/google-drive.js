// Saves the work into the folder "My Atlas" in the user's own Google Drive.
//
// Its connector is asked for its own form first, and nothing is written if that form is not
// understood.
import { claude } from "../claude/connection.js";
import { dataOf } from "../website/tool-answers.js";
import { folderContents } from "./folder.js";
import { MAX_PDF_BYTES, splitPath, toBase64 } from "./paths.js";
import { UNKNOWN_FORM, withSaved } from "./save-errors.js";

const CONNECTOR = "Google Drive";
const ROOT = "My Atlas";
const MAX_PAGES = 40;
const FOLDER_TYPE = "application/vnd.google-apps.folder";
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

/**
 * @param {(message: string) => void} tell  Says what is happening.
 * @returns {Promise<string[]>} The paths of the saved files.
 */
export async function saveToGoogleDrive(tell) {
  tell("Asking Google Drive…");
  const existingRoot = await findRoot();
  const folder = new GoogleDriveFolder(existingRoot, await readForm());
  const saved = [];
  const save = async (path, content) => {
    tell(`Saving ${splitPath(path)[1]}…`);
    await folder.upload(path, content);
    saved.push(path);
  };

  try {
    let contents = await folderContents({ maxPdfBytes: MAX_PDF_BYTES });
    const { parent, name } = contents.skill;
    const freeName = await folder.freeName(parent, name);
    if (freeName !== name) {
      contents = await folderContents({
        name: freeName,
        maxPdfBytes: MAX_PDF_BYTES,
      });
    }
    const { shared, notes, skill, work } = contents;

    await save(...notes);
    for (const [path, content] of skill.files) {
      await save(`${skill.parent}/${skill.name}/${path}`, content);
    }
    const workName = await folder.freeName(work.parent, work.name);
    for (const [path, content] of work.files) {
      await save(`${work.parent}/${workName}/${path}`, content);
    }
    // Last, because an answer about a folder can only be trusted when something is in it.
    for (const [path, content] of shared) {
      if (await folder.isSurelyMissing(path)) await save(path, content);
    }
    return saved;
  } catch (error) {
    throw withSaved(error, saved);
  }
}

/** The names of the fields differ between versions of the connector. */
async function readForm() {
  const tool = await claude.connectors
    .describeTool(CONNECTOR, "create_file")
    .catch(() => null);
  const fields = Object.keys(tool?.inputSchema?.properties || {});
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

/** Without an answer about whose folder it is, a new one is made. */
async function findRoot() {
  try {
    return (await findOwnFolders(ROOT))[0]?.id;
  } catch (error) {
    if (["tool_error", "bad_request"].includes(error?.code)) return undefined;
    throw error;
  }
}

/** @param {string} query  In the form that Google describes for this tool. */
const search = (query, pageToken) =>
  claude.connectors.callTool(
    CONNECTOR,
    "search_files",
    pageToken ? { query, pageToken } : { query },
    { cache: false },
  );

/**
 * Folders of this name that belong to the user. A search also finds what others have shared,
 * and the user's work must never land there. So the search asks only for the user's own, and
 * a folder is used only if the answer also names its owner and does not call it shared.
 */
async function findOwnFolders(name) {
  const query = `title = '${name.replace(/['\\]/g, "")}' and owner = 'me'`;
  return readItems(await search(query)).filter(
    (item) => item.name === name && item.type === FOLDER_TYPE && item.isOwn,
  );
}

/**
 * What is directly in a folder, also what others have put there. Empty if the answer is not
 * understood, not complete or not about this folder, so an empty list proves nothing.
 */
async function childrenOf(folderId) {
  const items = [];
  let pageToken;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const answer = await search(`parentId = '${folderId}'`, pageToken);
    const found = readItems(answer);
    if (found.some((item) => item.parent !== folderId)) return [];
    items.push(...found);
    pageToken = /"nextPageToken":"([^"]+)"/.exec(
      JSON.stringify(dataOf(answer)),
    )?.[1];
    if (!pageToken || !found.length) return items;
  }
  return [];
}

/** Finds the files in an answer, whatever they are wrapped in. */
function readItems(answer) {
  const items = [];
  const collect = (value) => {
    if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === "object") {
      const name = value.title || value.name;
      if (value.id && name) {
        items.push({
          id: String(value.id),
          name: String(name),
          type: String(value.mimeType || ""),
          parent: value.parentId ?? value.parents?.[0],
          isOwn: !!value.owner && !value.sharedWithMeTime,
        });
      } else Object.values(value).forEach(collect);
    }
  };
  collect(dataOf(answer));
  return items;
}

/** The folder "My Atlas". Paths are inside it, and '' is the folder itself. */
class GoogleDriveFolder {
  #form;
  /** The ids of folders, by path. */
  #ids = new Map();
  /** Folders made just now. Nothing can be in them yet. */
  #newIds = new Set();

  /** @param {string | undefined} rootId  Made when it is first needed, if it is not there. */
  constructor(rootId, form) {
    this.#form = form;
    if (rootId) this.#ids.set("", rootId);
  }

  /** The name itself, or with the time if it is taken. */
  async freeName(parent, name) {
    const parentId = await this.#idOf(parent);
    if (this.#newIds.has(parentId)) return name;
    const isTaken = (await findOwnFolders(name)).some(
      (folder) => folder.parent === parentId,
    );
    const time = new Date().toTimeString().slice(0, 5).replace(":", "");
    return isTaken ? `${name}-${time}` : name;
  }

  /**
   * Google Drive allows two files of the same name, so a file that may be there is not written.
   * The user's own rules must never get a rival.
   */
  async isSurelyMissing(path) {
    const [parent, name] = splitPath(path);
    const parentId = await this.#idOf(parent);
    if (this.#newIds.has(parentId)) return true;
    const items = await childrenOf(parentId).catch(() => []);
    const isSame = (item) => item.name.toLowerCase() === name.toLowerCase();
    return items.length > 0 && !items.some(isSame);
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
    if (!this.#ids.has(path)) {
      const [parent, name] = splitPath(path);
      const parentId = path ? await this.#idOf(parent) : null;
      const id =
        (parentId && (await this.#find(name, parentId))) ||
        (await this.#createFolder(path ? name : ROOT, parentId));
      this.#ids.set(path, id);
    }
    return this.#ids.get(path);
  }

  async #find(name, parentId) {
    if (this.#newIds.has(parentId)) return undefined;
    const folders = await findOwnFolders(name);
    if (folders.length && !folders.some((folder) => folder.parent))
      throw UNKNOWN_FORM;
    return folders.find((folder) => folder.parent === parentId)?.id;
  }

  async #createFolder(name, parentId) {
    const id = await this.#create(name, FOLDER_TYPE, parentId);
    if (!id) throw UNKNOWN_FORM;
    this.#newIds.add(id);
    return id;
  }

  async #create(name, type, parentId, data) {
    const form = this.#form;
    const input = { [form.name]: name, [form.type]: type };
    if (data != null) input[form.data] = data;
    if (parentId) input[form.parent] = parentId;
    if (form.keepAsIs) input[form.keepAsIs] = true;
    const answer = await claude.connectors.callTool(
      CONNECTOR,
      "create_file",
      input,
    );
    return readItems(answer)[0]?.id;
  }
}
