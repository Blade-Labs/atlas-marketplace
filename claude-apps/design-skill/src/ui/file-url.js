const urls = new WeakMap();

/** An address for a picture the user gave, for use in an <img>. Always the same for one file. */
export function fileUrl(file) {
  if (!urls.has(file)) urls.set(file, URL.createObjectURL(file));
  return urls.get(file);
}
