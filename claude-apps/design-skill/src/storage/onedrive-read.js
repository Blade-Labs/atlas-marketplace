// Reading the user's own OneDrive. Its folders are read one by one and never searched for by
// name: a search also finds folders of other people.
import { claude } from "../claude/connection.js";

export const CONNECTOR = "Microsoft 365";
const MAX_PAGES = 20;

/** @typedef {{id: string, name: string, isFolder: boolean}} Item */

export const call = (tool, input, options) =>
  claude.connectors.callTool(CONNECTOR, tool, input, options);

/** This connector answers in lines of text. */
async function readLines(input) {
  const { content = [] } = await call("read_resource", input, { cache: false });
  return content
    .filter((block) => block.type === "text")
    .flatMap((block) => block.text.split("\n"));
}

/** @returns {Promise<string>} The id of the drive. */
export async function findOwnDrive() {
  for (const line of await readLines({ uri: "drive:///users/me" })) {
    const drive = line.match(/^OneDrive \(drive\) file:\/\/\/([^/\s]+)/)?.[1];
    if (drive) return drive;
  }
  throw {
    code: "tool_error",
    message: "No OneDrive was found for this account.",
  };
}

/**
 * What is in a folder. A folder that somebody else shares can also stand here, but it lies in
 * their drive and is left out.
 * @returns {Promise<{items: Item[], isPartial: boolean}>}
 */
export async function readFolder(drive, folderId) {
  const items = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const uri = `file:///${drive}/${folderId}`;
    const lines = await readLines({ uri, startPage: page });
    for (const line of lines) {
      const [, name, type, itemDrive, id] =
        line.match(
          /^(.*) \((folder|file), \d+ bytes\) file:\/\/\/([^/]+)\/(\S+)$/,
        ) || [];
      if (id && isSameDrive(itemDrive, drive))
        items.push({ id, name, isFolder: type === "folder" });
    }
    if (!lines.some((line) => /^Note:.*startPage/.test(line)))
      return { items, isPartial: false };
  }
  return { items, isPartial: true };
}

/** The same id may be written in capitals or with %21 for an exclamation mark. */
const isSameDrive = (one, other) => {
  const plain = (id) => id.replace(/%21/g, "!").toLowerCase();
  return plain(one) === plain(other);
};
