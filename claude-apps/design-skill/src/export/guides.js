// The files that are the same for everybody. They lie in skill/ and folder/ beside the page
// and are fetched once, so there is only one copy of each text.

const GUIDES = [
  "formats/app-screen.md",
  "formats/deck.md",
  "formats/document.md",
  "formats/email.md",
  "formats/one-pager.md",
  "formats/social-post.md",
  "formats/website.md",
  "method/check.md",
  "method/layout.md",
  "method/reader.md",
];

/** Standing rules for the AI apps that use the folder. The user sees them before saving. */
export const LIBRARY_RULES = "AGENTS.md";

/**
 * Files for the user's folder: where they lie here, and where they go. They have other names here,
 * because coding tools would follow an AGENTS.md in this repository.
 */
const FOLDER_FILES = {
  "folder/atlasignore.txt": ".atlasignore",
  "folder/rules-for-ai-apps.md": LIBRARY_RULES,
};

/** @typedef {[path: string, content: string | Blob]} FileEntry */

export const guides = {
  /** @type {'loading' | 'ready' | 'failed'} */
  status: "loading",
  /** @type {FileEntry[]} The guides in the skill. */
  skill: [],
  /** @type {FileEntry[]} The files that make a folder a My Atlas folder. */
  folder: [],
};

/** Fetches the files. Never fails: `guides.status` says how it went. */
export async function loadGuides() {
  guides.status = "loading";
  try {
    [guides.skill, guides.folder] = await Promise.all([
      Promise.all(
        GUIDES.map(async (path) => [path, await fetchText(`skill/${path}`)]),
      ),
      Promise.all(
        Object.entries(FOLDER_FILES).map(async ([from, to]) => [
          to,
          await fetchText(from),
        ]),
      ),
    ]);
    guides.status = "ready";
  } catch {
    guides.status = "failed";
  }
}

async function fetchText(path) {
  const answer = await fetch(path);
  if (!answer.ok) throw new Error(`${path} could not be loaded`);
  return answer.text();
}
