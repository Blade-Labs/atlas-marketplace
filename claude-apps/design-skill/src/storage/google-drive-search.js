// Finding files and folders in the user's Google Drive, in the words that Google describes for
// the tool search_files of its connector.
import { claude } from "../claude/connection.js";
import { dataOf } from "../claude/tool-answers.js";

export const CONNECTOR = "Google Drive";
export const FOLDER_TYPE = "application/vnd.google-apps.folder";
/** The id that Google takes for the top of My Drive. Its answers give the real one instead. */
export const TOP_ID = "root";
const MAX_PAGES = 20;

/** Wishes that make an answer short, for connectors that know them. */
const WISHES = { pageSize: 100, excludeContentSnippets: true };

/**
 * @typedef {object} Item
 * @property {string} id
 * @property {string} name
 * @property {string} type
 * @property {string} [parent]
 * @property {string} [link]
 * @property {boolean} isOwn  The answer names an owner and does not call it shared.
 */

/** The fields of search_files, asked for once. @type {string[] | null} */
let searchFields = null;

/** The names of the fields that a tool takes. */
export async function fieldsOf(tool) {
  const described = await claude.connectors
    .describeTool(CONNECTOR, tool)
    .catch(() => null);
  return Object.keys(described?.inputSchema?.properties || {});
}

/** One clause of a question, such as title = 'My Atlas'. */
export const is = (field, value) =>
  `${field} = '${String(value).replace(/['\\]/g, "\\$&")}'`;

/**
 * @param {string[]} clauses
 * @returns {Promise<{items: Item[], isPartial: boolean}>}
 */
export async function search(...clauses) {
  searchFields ??= await fieldsOf("search_files");
  const wishes = Object.entries(WISHES).filter(([name]) =>
    searchFields.includes(name),
  );
  const input = {
    query: clauses.join(" and "),
    ...Object.fromEntries(wishes),
  };
  /** @type {Map<string, Item>} One file may be named on two pages. */
  const items = new Map();
  let pageToken;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const answer = await claude.connectors.callTool(
      CONNECTOR,
      "search_files",
      pageToken ? { ...input, pageToken } : input,
      { cache: false },
    );
    const found = readItems(answer);
    for (const item of found) items.set(item.id, item);
    pageToken = nextPage(answer);
    if (!pageToken || !found.length)
      return { items: [...items.values()], isPartial: false };
  }
  return { items: [...items.values()], isPartial: true };
}

const nextPage = (answer) =>
  /"nextPageToken":"([^"]+)"/.exec(JSON.stringify(dataOf(answer)))?.[1];

/**
 * Folders that belong to the user. A search also finds what others have shared, and the user's
 * work must never land there. So the search asks only for the user's own, and a folder is used
 * only if the answer also names its owner and does not call it shared.
 */
export async function searchOwnFolders(...clauses) {
  const { items, isPartial } = await search(
    ...clauses,
    is("mimeType", FOLDER_TYPE),
    is("owner", "me"),
  );
  const folders = items.filter(
    ({ type, isOwn }) => type === FOLDER_TYPE && isOwn,
  );
  return { folders, isPartial };
}

/** Finds the files in an answer, whatever they are wrapped in. @returns {Item[]} */
export function readItems(answer) {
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
          link: value.viewUrl ?? value.webViewLink,
          isOwn:
            !!value.owner && !value.sharedWithMeTime && !value.sharedDriveId,
        });
      } else Object.values(value).forEach(collect);
    }
  };
  collect(dataOf(answer));
  return items;
}
