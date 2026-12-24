// Saves the work and the skill into a folder. Nothing that is already there is changed.
import { folderContents } from "../export/folder.js";
import { MAX_PDF_BYTES, splitPath } from "../export/paths.js";
import { withSaved } from "./save-errors.js";

/**
 * @param {import('./storage.js').Storage} storage
 * @param {import('./storage.js').Trail} trail  Where to. The last folder is made if it has no id.
 * @param {(message: string) => void} tell      Says what is happening.
 * @returns {Promise<{paths: string[], trail: import('./storage.js').Trail}>} What was saved, where.
 */
export async function saveWork(storage, trail, tell) {
  tell(`Asking ${storage.name}…`);
  const folder = await storage.open(trail);
  const paths = [];
  const save = async (path, content) => {
    tell(`Saving ${splitPath(path)[1]}…`);
    await folder.upload(path, content);
    paths.push(path);
  };
  const trailNow = () => [...trail.slice(0, -1), folder.place()];

  try {
    let contents = await folderContents({ maxPdfBytes: MAX_PDF_BYTES });
    const { parent, name } = contents.skill;
    const freeName = await folder.freeName(parent, name);
    if (freeName !== name) {
      // The name also stands inside the skill.
      contents = await folderContents({
        name: freeName,
        maxPdfBytes: MAX_PDF_BYTES,
      });
    }
    const { shared, notes, skill, work } = contents;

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
    // Last, because an answer about a folder can only be trusted when something is in it.
    for (const [path, content] of shared) {
      if (await folder.isSurelyMissing(path)) await save(path, content);
    }
    return { paths, trail: trailNow() };
  } catch (error) {
    throw withSaved(error, paths, folder.place().id ? trailNow() : null);
  }
}
