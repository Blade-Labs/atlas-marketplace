// Pictures from other websites, and the colours in them.
import { createCanvas, loadPicture, readableContext } from "../logo/picture.js";
import { distance, toHex } from "../theme/colour.js";
import { blobFromDataUrl, pictureInText } from "../claude/tool-answers.js";

/**
 * A page cannot show a picture from another website. This gets the picture itself: the
 * address goes to images.weserv.nl, a public picture service, which answers with the picture
 * as text, and the user's reader opens that.
 * @param {string} size  How the service should make it, such as "w=720&output=png".
 * @param {import('./chosen-reader.js').Reader} reader
 * @param {import('./chosen-reader.js').CallTool} call
 */
export async function fetchPicture(url, size, reader, call) {
  if (url.startsWith("data:")) return blobFromDataUrl(url);
  if (!/^https?:\/\//.test(url)) return null;
  const address = `https://images.weserv.nl/?url=${encodeURIComponent(url)}&${size}&encoding=base64`;
  return pictureInText(await reader.readPictureText(address, call));
}

/**
 * The colours that are really in a picture, the most used first. Strong colours count more,
 * as a brand colour is often only a small button.
 */
export async function coloursIn(file) {
  const picture = await loadPicture(file);
  const canvas = createCanvas(
    200,
    (200 * picture.naturalHeight) / picture.naturalWidth,
  );
  const context = readableContext(canvas);
  context.imageSmoothingEnabled = false;
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = data.length / 4;

  const byTone = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const key = [data[i] >> 4, data[i + 1] >> 4, data[i + 2] >> 4].join();
    const tone = byTone.get(key) || { count: 0, sum: [0, 0, 0] };
    tone.count++;
    for (let channel = 0; channel < 3; channel++)
      tone.sum[channel] += data[i + channel];
    byTone.set(key, tone);
  }

  const tones = [...byTone.values()].map(({ count, sum }) => {
    const colour = sum.map((value) => value / count);
    const strength = (Math.max(...colour) - Math.min(...colour)) / 255;
    return { colour, count, weight: (count / pixels) * (1 + 6 * strength) };
  });
  const chosen = [];
  for (const { colour, count } of tones.sort((a, b) => b.weight - a.weight)) {
    if (count < pixels * 0.002) continue;
    if (!chosen.some((known) => distance(known, colour) < 42))
      chosen.push(colour);
    if (chosen.length > 5) break;
  }
  return chosen.map((colour) => toHex(colour).toUpperCase());
}
