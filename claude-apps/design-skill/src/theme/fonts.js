// The typefaces themes may use. The same families lie in fonts/, for drawing pictures of a design.

const HEAVIEST = {
  Archivo: 800,
  "Barlow Condensed": 800,
  "Bricolage Grotesque": 800,
  "DM Sans": 800,
  Figtree: 800,
  Fraunces: 800,
  Geist: 800,
  "Instrument Sans": 700,
  "Instrument Serif": 400,
  Inter: 800,
  "JetBrains Mono": 800,
  Manrope: 800,
  Newsreader: 800,
  Onest: 800,
  Outfit: 800,
  "Playfair Display": 800,
  "Schibsted Grotesk": 800,
  Sora: 800,
  "Source Serif 4": 800,
  "Space Grotesk": 700,
  "Young Serif": 400,
};

export const FONT_FAMILIES = Object.keys(HEAVIEST);

export const heaviestWeight = (family) => HEAVIEST[family];

export const isSerif = (family) =>
  /Serif|Fraunces|Newsreader|Playfair/.test(family);

/** The CSS value for a family, with a fallback of the same kind. */
export function fontStack(family) {
  const mono = family === "JetBrains Mono";
  const fallback = isSerif(family)
    ? "Georgia, serif"
    : mono
      ? "monospace"
      : "system-ui, sans-serif";
  return `"${family}", ${fallback}`;
}

/** The address of the stylesheet that loads both typefaces of a theme. */
export function fontStylesheet({ display, text }) {
  const families = [...new Set([display, text])].map((family) => {
    const heaviest = heaviestWeight(family);
    const weights = [400, 500, 600, 700, 800].filter(
      (weight) => weight <= heaviest,
    );
    const range = heaviest > 400 ? `:wght@${weights.join(";")}` : "";
    return `family=${family.replace(/ /g, "+")}${range}`;
  });
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}
