// Paths inside the user's folder, and files as the connectors take them.

/**
 * A connector takes files up to about one megabyte, so a PDF saved through one may be drawn a
 * little less sharp.
 */
export const MAX_PDF_BYTES = 700_000;

/** "a/b/c.md" becomes ["a/b", "c.md"]. */
export function splitPath(path) {
  const end = path.lastIndexOf("/");
  return end < 0 ? ["", path] : [path.slice(0, end), path.slice(end + 1)];
}

/** "notes.md" becomes "notes-2.md", and "work" becomes "work-2". */
export const withEnding = (name, ending) =>
  name.replace(/(\.md)?$/, `-${ending}$1`);

/** @param {Blob} blob @returns {Promise<string>} */
export const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(reader.result.slice(reader.result.indexOf(",") + 1));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
