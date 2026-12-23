// Loading and drawing pictures.

/** Width in pixels that an SVG is drawn at, whatever it says about itself. */
const SVG_WIDTH = 720;

export const isSvg = (file) => /svg/.test(file.type || "");

/** A canvas of this size, at least one pixel each way. */
export function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

/** For canvases whose pixels are read back. */
export const readableContext = (canvas) =>
  canvas.getContext("2d", { willReadFrequently: true });

/**
 * Loads a picture file, ready to draw.
 * @param {Blob} file
 * @returns {Promise<HTMLImageElement>}
 * @throws {{code: 'bad_picture'}}
 */
export async function loadPicture(file) {
  const image = new Image();
  const address = URL.createObjectURL(
    isSvg(file) ? await withSize(file) : file,
  );
  try {
    image.src = address;
    await image.decode();
    return image;
  } catch {
    // Some browsers cannot decode() a picture that they can still show.
    return await new Promise((resolve, reject) => {
      image.onload = () => resolve(image);
      image.onerror = () => reject({ code: "bad_picture" });
      image.src = address;
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(address), 9000);
  }
}

/** An SVG may have no size of its own, and then it cannot be drawn. This gives it one. */
async function withSize(file) {
  const svg = new DOMParser().parseFromString(
    await file.text(),
    "image/svg+xml",
  ).documentElement;
  if (svg.nodeName.toLowerCase() !== "svg") throw { code: "bad_picture" };
  const viewBox = (svg.getAttribute("viewBox") || "")
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const width = viewBox[2] || parseFloat(svg.getAttribute("width")) || 600;
  const height = viewBox[3] || parseFloat(svg.getAttribute("height")) || 300;
  svg.setAttribute("width", SVG_WIDTH);
  svg.setAttribute("height", Math.round(height * (SVG_WIDTH / width)));
  return new Blob([new XMLSerializer().serializeToString(svg)], {
    type: "image/svg+xml",
  });
}
