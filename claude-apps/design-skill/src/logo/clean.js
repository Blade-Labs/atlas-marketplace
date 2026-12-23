// Cleans a logo: takes away a plain ground, trims the edges, measures its colours, and makes
// a light and a dark version. It works on the user's real file and never draws a logo.
import { distance, rgb, toHex } from "../theme/colour.js";
import { findGround, removeGround } from "./ground.js";
import { createCanvas, loadPicture, readableContext } from "./picture.js";
import { enclosedParts } from "./regions.js";

/**
 * @typedef {object} Logo
 * @property {string} src      The clean logo as a data address.
 * @property {string} light    A version for dark grounds, or '' if there is none.
 * @property {string} dark     A version for light grounds, or ''.
 * @property {boolean} one     The logo has a single colour.
 * @property {string[]} colours  Its main colours, the most used first.
 * @property {string} hex      Its strongest real colour, or '' if it is all grey.
 * @property {string} ground   The plain ground it stood on, or ''.
 * @property {[string, boolean, number][]} ink  A sample of its colours, each with "is it grey".
 * @property {number} ratio    Width divided by height.
 * @property {number} busy     How many colours it has. A photo has many.
 * @property {boolean} [found]  Claude cut it out of a screenshot.
 * @property {boolean} [web]    It came from the website.
 * @property {string} [file]    The name of the user's file.
 */

const MAX_WIDTH = 560;
const MAX_HEIGHT = 260;

/** Black, white and grey: the parts that may be turned light or dark. */
const isGrey = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) < 38;

/**
 * @param {Blob} file
 * @param {{x: number, y: number, w: number, h: number}} [area]  The part of the picture with the logo.
 * @returns {Promise<Logo | {photo: true}>}
 */
export async function readLogo(file, area) {
  const drawn = await drawLarge(file, area);
  const context = readableContext(drawn);
  const image = context.getImageData(0, 0, drawn.width, drawn.height);

  const { ground, isPhoto } = findGround(image);
  if (isPhoto && !area) return { photo: true };
  if (ground) removeGround(image, ground);

  const bounds = visibleBounds(image);
  context.putImageData(image, 0, 0);
  const trimmed = trim(drawn, bounds);
  return describe(trimmed, ground);
}

/** Draws the logo large, so that its edges can be cut finely. */
async function drawLarge(file, area) {
  const picture = await loadPicture(file);
  const from = area || {
    x: 0,
    y: 0,
    w: picture.naturalWidth || 600,
    h: picture.naturalHeight || 300,
  };
  const scale = Math.min(4, 720 / from.w, 400 / from.h);
  const canvas = createCanvas(from.w * scale, from.h * scale);
  const context = readableContext(canvas);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    picture,
    from.x,
    from.y,
    from.w,
    from.h,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas;
}

/** The smallest box around everything that can be seen. */
function visibleBounds({ data, width, height }) {
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let i = 0; i < width * height; i++) {
    if (data[i * 4 + 3] <= 40) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right - left < 6 || bottom - top < 4) throw { code: "bad_picture" };
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

function trim(canvas, { left, top, width, height }) {
  const scale = Math.min(1, MAX_WIDTH / width, MAX_HEIGHT / height);
  const trimmed = createCanvas(width * scale, height * scale);
  const context = readableContext(trimmed);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    canvas,
    left,
    top,
    width,
    height,
    0,
    0,
    trimmed.width,
    trimmed.height,
  );
  return trimmed;
}

/** Measures the clean logo and makes its light and dark versions. @returns {Logo} */
function describe(canvas, ground) {
  const { width, height } = canvas;
  const image = readableContext(canvas).getImageData(0, 0, width, height);
  const { samples, tones, total } = countColours(image);

  const average = (tone) =>
    toHex(tone.sum.map((value) => value / tone.count)).toUpperCase();
  const colours = [];
  for (const tone of tones) {
    const colour = average(tone);
    const isNew = !colours.some(
      (known) => distance(rgb(known), rgb(colour)) < 60,
    );
    if (tone.count > total * 0.03 && isNew) colours.push(colour);
    if (colours.length > 3) break;
  }
  const strongest = tones.find(
    (tone) => !tone.grey && tone.count > total * 0.03,
  );

  // Only grey parts may be turned light or dark, and not those inside a coloured shape: a
  // white letter in a green badge stays white.
  const kept = greyInsideColour(image);
  const single = colours.length < 2;
  const partlyGrey =
    !single && tones.some((tone) => tone.grey && tone.count > total * 0.03);
  const recoloured = (value) =>
    single || partlyGrey ? repaint(image, value, partlyGrey ? kept : null) : "";

  const every = Math.max(1, Math.floor(samples.length / 160));
  return {
    src: canvas.toDataURL("image/png"),
    light: recoloured(250),
    dark: recoloured(20),
    one: single,
    colours,
    hex: strongest ? average(strongest) : "",
    ground: ground ? toHex(ground) : "",
    ink: samples
      .filter(({ at }, i) => i % every === 0 && !kept[at])
      .map(({ hex, grey }) => [hex, grey]),
    ratio: +(width / height).toFixed(2),
    busy: tones.filter((tone) => tone.count > total * 0.004).length,
  };
}

/** Counts the solid pixels by rough colour, the most used first, and keeps some as samples. */
function countColours({ data }) {
  const pixels = data.length / 4;
  const sampleEvery = Math.max(1, Math.floor(pixels / 4000));
  const samples = [];
  const byTone = new Map();
  for (let at = 0; at < pixels; at++) {
    if (data[at * 4 + 3] <= 200) continue;
    const colour = [data[at * 4], data[at * 4 + 1], data[at * 4 + 2]];
    const grey = isGrey(...colour);
    if (at % sampleEvery === 0) samples.push({ hex: toHex(colour), grey, at });
    const key = colour.map((value) => value >> 4).join();
    // A tone is grey if the first pixel found of it is.
    const tone = byTone.get(key) || { count: 0, grey, sum: [0, 0, 0] };
    tone.count++;
    colour.forEach((value, i) => (tone.sum[i] += value));
    byTone.set(key, tone);
  }
  const tones = [...byTone.values()].sort((a, b) => b.count - a.count);
  const total = tones.reduce((all, tone) => all + tone.count, 0) || 1;
  return { samples, tones, total };
}

/** Marks the grey parts that lie inside coloured ones. */
function greyInsideColour({ data, width, height }) {
  const isNeutral = (at) =>
    data[at * 4 + 3] > 60 &&
    isGrey(data[at * 4], data[at * 4 + 1], data[at * 4 + 2]);
  return enclosedParts({
    width,
    height,
    reach: 3,
    belongs: isNeutral,
    // Everything beside a grey part counts, also what lies outside the logo.
    counts: () => true,
    isColoured: (at) => at !== null && data[at * 4 + 3] > 120 && !isNeutral(at),
  });
}

/** The logo with its grey parts, or all of it, in one shade. */
function repaint({ data, width, height }, value, kept) {
  const painted = new ImageData(new Uint8ClampedArray(data), width, height);
  for (let i = 0; i < data.length; i += 4) {
    const mayTurn =
      !kept || (isGrey(data[i], data[i + 1], data[i + 2]) && !kept[i / 4]);
    if (mayTurn) painted.data.fill(value, i, i + 3);
  }
  const canvas = createCanvas(width, height);
  canvas.getContext("2d").putImageData(painted, 0, 0);
  return canvas.toDataURL("image/png");
}
