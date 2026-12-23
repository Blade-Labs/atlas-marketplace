// Colour maths. Colours go in and come out as hex text.

/** "#0F5C40" or "#fff" to [red, green, blue], each 0 to 255. */
export function rgb(hex) {
  let digits = hex.slice(1);
  if (digits.length < 6)
    digits = [...digits].map((digit) => digit + digit).join("");
  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16));
}

/** [red, green, blue] back to hex. */
export const toHex = (channels) =>
  "#" +
  channels
    .map((value) => Math.round(value).toString(16).padStart(2, "0"))
    .join("");

const toLinear = (value) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const fromLinear = (value) =>
  value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
const linearRgb = (hex) => rgb(hex).map((value) => toLinear(value / 255));

/** How light a colour looks: 0 is black, 1 is white. */
export function luminance(hex) {
  const [red, green, blue] = linearRgb(hex);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** A ground this dark needs light text. */
export const isDark = (hex) => luminance(hex) < 0.2;

/** The contrast ratio of the web accessibility guidelines, from 1 to 21. */
export function contrast(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  );
  return (lighter + 0.05) / (darker + 0.05);
}

/** The colour that lies `share` of the way from one to the other. */
export function mix(from, to, share) {
  const target = rgb(to);
  return toHex(
    rgb(from).map((value, i) => value + (target[i] - value) * share),
  );
}

/** Moves a colour towards black or white, only as far as needed to be read on all the grounds. */
export function readable(colour, grounds, needed) {
  const worst = (candidate) =>
    Math.min(...grounds.map((ground) => contrast(candidate, ground)));
  const end = worst("#000000") >= worst("#ffffff") ? "#000000" : "#ffffff";
  for (let share = 0; share <= 1; share += 0.08) {
    const candidate = mix(colour, end, share);
    if (worst(candidate) >= needed) return candidate;
  }
  return end;
}

/** The distance between two [red, green, blue] colours. */
export const distance = (a, b) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** How strong a colour is: 0 is grey. */
export function vividness(hex) {
  const channels = rgb(hex).map((value) => value / 255);
  return Math.max(...channels) - Math.min(...channels);
}

/** Above 0 for reds and yellows, below 0 for blues. */
export function warmth(hex) {
  const [red, , blue] = rgb(hex).map((value) => value / 255);
  return red - blue;
}

/** Lightness, strength and hue in OKLCH, where equal steps look equal to the eye. */
export function toLch(hex) {
  const [red, green, blue] = linearRgb(hex);
  const long = Math.cbrt(
    0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue,
  );
  const medium = Math.cbrt(
    0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue,
  );
  const short = Math.cbrt(
    0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue,
  );
  const lightness =
    0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const b = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return [lightness, Math.hypot(a, b), hue];
}

/** From OKLCH to hex. A colour no screen can show is made weaker until one can. */
export function fromLch(lightness, strength, hue) {
  const angle = (hue * Math.PI) / 180;
  for (let chroma = strength; ; chroma *= 0.96) {
    const a = chroma * Math.cos(angle);
    const b = chroma * Math.sin(angle);
    const long = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const medium = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const short = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const channels = [
      4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
      -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
      -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
    ];
    if (
      chroma < 0.001 ||
      channels.every((value) => value >= -0.001 && value <= 1.001)
    ) {
      return toHex(
        channels.map(
          (value) => fromLinear(Math.min(1, Math.max(0, value))) * 255,
        ),
      );
    }
  }
}
