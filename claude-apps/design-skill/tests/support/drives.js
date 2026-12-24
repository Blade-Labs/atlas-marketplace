// Folders and files as the user may have them in a drive, and what the app put there.
import path from "node:path";

const FOLDER_TYPE = "application/vnd.google-apps.folder";

/**
 * Google Drive holding these paths. A path that ends in / is a folder. A folder in `others`
 * belongs to somebody else, and one in `unclear` does not say whose it is.
 * @param {string[]} paths @param {{others?: string[], unclear?: string[]}} [whose]
 */
export function googleFiles(paths, { others = [], unclear = [] } = {}) {
  const files = new Map();
  const add = (full, isFolder) => {
    if (full === "." || files.has(full)) return;
    const parent = path.posix.dirname(full);
    add(parent, true);
    files.set(full, {
      id: `id:${full}`,
      title: path.posix.basename(full),
      parentId: parent === "." ? "root" : `id:${parent}`,
      viewUrl: `https://drive.google.com/drive/folders/${files.size}`,
      ...(isFolder ? { mimeType: FOLDER_TYPE } : { content: "b2xk" }),
      ...(others.includes(full) ? { owner: "other@example.com" } : {}),
      ...(!others.includes(full) && !unclear.includes(full)
        ? { owner: "user@example.com" }
        : {}),
    });
  };
  for (const full of paths) add(full.replace(/\/$/, ""), full.endsWith("/"));
  for (const full of [...others, ...unclear]) add(full, true);
  return [...files.values()];
}

/** OneDrive holding these paths. @param {string[]} paths */
export const oneDriveFiles = (paths) =>
  googleFiles(paths).map(({ id, title, parentId, mimeType }) => ({
    id: id.replace(/\W/g, "_"),
    parent: parentId === "root" ? "" : parentId.replace(/\W/g, "_"),
    name: title,
    folder: !!mimeType,
  }));

/** The paths of all files in a drive that hold something. */
export function savedPaths(files) {
  const byId = new Map(files.map((file) => [file.id, file]));
  const pathOf = (file) => {
    const above = byId.get(file.parentId ?? file.parent);
    const name = file.title ?? file.name;
    return above ? `${pathOf(above)}/${name}` : name;
  };
  return files
    .filter(({ content }) => content)
    .map(pathOf)
    .sort();
}
