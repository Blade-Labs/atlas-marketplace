// Saves the work into the folder "My Atlas" in the user's own OneDrive.
import { claude } from "../claude/connection.js";
import { folderContents } from "./folder.js";
import { MAX_PDF_BYTES, splitPath, toBase64 } from "./paths.js";
import { withSaved } from "./save-errors.js";

const CONNECTOR = "Microsoft 365";
const MAX_PAGES = 20;

const call = (tool, input, options) =>
  claude.connectors.callTool(CONNECTOR, tool, input, options);

/** This connector answers in lines of text. */
async function readLines(input) {
  const { content = [] } = await call("read_resource", input, { cache: false });
  return content
    .filter((block) => block.type === "text")
    .flatMap((block) => block.text.split("\n"));
}

/**
 * @param {(message: string) => void} tell  Says what is happening.
 * @returns {Promise<string[]>} The paths of the saved files.
 */
export async function saveToOneDrive(tell) {
  tell("Finding your OneDrive…");
  const folder = new OneDriveFolder(await findOwnDrive());
  const saved = [];
  const save = async (path, content) => {
    tell(`Saving ${splitPath(path)[1]}…`);
    await folder.upload(path, content);
    saved.push(path);
  };

  try {
    // Nothing that is already there is changed. A name that is taken gets a number.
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

    for (const [path, content] of shared) {
      if (!(await folder.has(path))) await save(path, content);
    }
    const [notesParent, notesName] = splitPath(notes[0]);
    await save(
      `${notesParent}/${await folder.freeName(notesParent, notesName)}`,
      notes[1],
    );
    for (const [path, content] of skill.files) {
      await save(`${skill.parent}/${skill.name}/${path}`, content);
    }
    const workName = await folder.freeName(work.parent, work.name);
    for (const [path, content] of work.files) {
      await save(`${work.parent}/${workName}/${path}`, content);
    }
    return saved;
  } catch (error) {
    throw withSaved(error, saved);
  }
}

async function findOwnDrive() {
  for (const line of await readLines({ uri: "drive:///users/me" })) {
    const drive = line.match(/^OneDrive \(drive\) file:\/\/\/([^/\s]+)/)?.[1];
    if (drive) return drive;
  }
  throw {
    code: "tool_error",
    message: "No OneDrive was found for this account.",
  };
}

/** The folder "My Atlas" in one drive. Paths are inside it, and '' is the folder itself. */
class OneDriveFolder {
  #drive;
  /** The ids of folders, by path. */
  #ids = new Map();
  /** What was in a folder when it was first looked at, by path. */
  #contents = new Map();

  constructor(drive) {
    this.#drive = drive;
  }

  async has(path) {
    const [parent, name] = splitPath(path);
    const isSame = (item) => item.name.toLowerCase() === name.toLowerCase();
    return (await this.#list(parent)).some(isSame);
  }

  /** The name itself, or with a number if it is taken. */
  async freeName(parent, name) {
    const taken = (await this.#list(parent)).map((item) =>
      item.name.toLowerCase(),
    );
    const dot = name.lastIndexOf(".md");
    const numbered = (number) =>
      dot > 0 ? `${name.slice(0, dot)}-${number}.md` : `${name}-${number}`;
    let free = name;
    for (let number = 2; taken.includes(free.toLowerCase()); number++)
      free = numbered(number);
    return free;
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
      this.#contents.set(path, await this.#read(await this.#idOf(path)));
    }
    return this.#contents.get(path);
  }

  /** The id of a folder. It and the folders above it are made if they are not there. */
  async #idOf(path) {
    if (!this.#ids.has(path)) {
      const [parent, name] = splitPath(path);
      const id = path
        ? await this.#findOrCreate(await this.#idOf(parent), name)
        : await this.#findOrCreate("", "My Atlas");
      this.#ids.set(path, id);
    }
    return this.#ids.get(path);
  }

  async #findOrCreate(parentId, name) {
    const find = async () =>
      (await this.#read(parentId)).find(
        (item) =>
          item.isFolder && item.name.toLowerCase() === name.toLowerCase(),
      )?.id;
    const existing = await find();
    if (existing) return existing;
    const answer = await call("sharepoint_create_folder", {
      driveId: this.#drive,
      name,
      ...(parentId ? { parentItemId: parentId } : {}),
    });
    const id = answer.payload?.id || (await find());
    if (!id)
      throw {
        code: "tool_error",
        message: "The new folder could not be found.",
      };
    return id;
  }

  /**
   * What is in a folder. The folders are read one by one and never searched for by name: a
   * search also finds folders of other people.
   */
  async #read(folderId) {
    const items = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const uri = `file:///${this.#drive}/${folderId}`;
      const lines = await readLines({ uri, startPage: page });
      for (const line of lines) {
        const match = line.match(
          /^(.*) \((folder|file), \d+ bytes\) file:\/\/\/[^/]+\/(\S+)$/,
        );
        if (match)
          items.push({
            name: match[1],
            isFolder: match[2] === "folder",
            id: match[3],
          });
      }
      if (!lines.some((line) => /^Note:.*startPage/.test(line))) break;
    }
    return items;
  }
}
