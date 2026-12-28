// Files for the user's computer.
import { claude } from "../claude/connection.js";
import { FILE_NAMES } from "../formats.js";
import { brandName, state } from "../state.js";
import { slugify } from "../text.js";
import { dressed } from "../theme/shown.js";
import { folderContents } from "./folder.js";
import { makePdf } from "./pdf.js";
import { skillFiles, skillName } from "./skill-files.js";

/** @typedef {import('./guides.js').FileEntry} FileEntry */

/**
 * Downloads one finished piece.
 * @param {import('../formats.js').Piece} piece
 * @param {'pdf' | 'html'} kind
 * @returns {Promise<'pdf' | 'html'>} What it became: where no PDF can be made it is a web page.
 */
export async function downloadPiece(piece, kind) {
  const pdf = kind === "pdf" ? await makePdf(piece).catch(() => null) : null;
  const saved = pdf ? "pdf" : "html";
  await claude.downloads.save({
    filename: `${slugify(brandName())}-${FILE_NAMES[piece]}.${saved}`,
    data: pdf || new Blob([dressed(state.html[piece])], { type: "text/html" }),
  });
  return saved;
}

/** The skill as Claude takes it: a zip with one folder. */
export async function downloadSkill(atlas) {
  const name = atlas?.name ?? skillName();
  const files = atlas ? Object.entries(atlas.files) : skillFiles(name);
  await downloadZip(
    atlas ? `${name}-atlas.zip` : `${name}.zip`,
    files.map(([path, content]) => [`${name}/${path}`, content]),
  );
}

/** Everything as a My Atlas folder. */
export async function downloadFolder() {
  const { shared, notes, skill, work } = await folderContents();
  const files = [
    ...shared,
    notes,
    ...skill.files.map(([path, content]) => [
      `${skill.parent}/${skill.name}/${path}`,
      content,
    ]),
    ...work.files.map(([path, content]) => [
      `${work.parent}/${work.name}/${path}`,
      content,
    ]),
  ];
  await downloadZip(
    "My Atlas.zip",
    files.map(([path, content]) => [`My Atlas/${path}`, content]),
  );
}

/** @param {FileEntry[]} files */
async function downloadZip(filename, files) {
  const zip = new globalThis.JSZip();
  for (const [path, content] of files) zip.file(path, content);
  await claude.downloads.save({
    filename,
    data: await zip.generateAsync({ type: "blob" }),
  });
}
