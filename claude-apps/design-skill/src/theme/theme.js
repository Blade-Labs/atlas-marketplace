// A theme is a small set of values. Every layout and design draws from it.
import { nextId } from "../state.js";
import {
  contrast,
  fromLch,
  isDark,
  luminance,
  mix,
  readable,
  toLch,
} from "./colour.js";
import { heaviestWeight } from "./fonts.js";

/**
 * @typedef {object} Theme
 * @property {string} id
 * @property {string} name
 * @property {string} ground       Page background.
 * @property {string} surface      Cards and panels.
 * @property {string} ink          Text.
 * @property {string} muted        Secondary text.
 * @property {string} line         Hairlines.
 * @property {string} accent       What to press.
 * @property {string} onAccent     Text on the accent.
 * @property {string} panel        The one strong contrast area.
 * @property {string} panelAccent  The accent on that area.
 * @property {string} display      Typeface of headings.
 * @property {string} text         Typeface of everything else.
 * @property {number} weight       Weight of headings.
 * @property {number} tracking     Letter spacing of headings, in em.
 * @property {number} radius       Corners, in pixels.
 * @property {'line' | 'shadow' | 'flat'} edge  How a card stands out.
 * @property {string} [suits]      Kinds of business, for Claude to choose by.
 *
 * Worked out by completeTheme():
 * @property {string} [accentText]     The accent, readable as text.
 * @property {string} [panelInk]
 * @property {string} [panelMuted]
 * @property {string} [panelLine]
 * @property {string} [onPanelAccent]
 *
 * Once it is on offer to the user:
 * @property {string} [lib]       Id in the library.
 * @property {string} [idea]      What it does for this business.
 * @property {boolean} [best]     Marked as the best choice, with `tag` as the words for it.
 * @property {string} [tag]
 *
 * Once the user has mixed it:
 * @property {string} [from]      Id of the theme the colours came from.
 * @property {string} [typeFrom]  Id of the theme the lettering came from.
 * @property {string} [own]       The user's own colour.
 * @property {string} [mixed]     The mix in words, for Claude.
 */

export const COLOUR_FIELDS = [
  "ground",
  "surface",
  "ink",
  "muted",
  "line",
  "accent",
  "onAccent",
  "panel",
  "panelAccent",
];
export const TYPE_FIELDS = ["display", "text", "weight", "tracking"];
export const THEME_FIELDS = [
  ...COLOUR_FIELDS,
  ...TYPE_FIELDS,
  "radius",
  "edge",
];

/** Works out the values that follow from the others, and keeps every text readable. */
export function completeTheme(theme) {
  const complete = { ...theme };
  const grounds = [theme.ground, theme.surface];
  complete.ink = readable(theme.ink, grounds, 7);
  complete.muted = readable(theme.muted, grounds, 4.6);
  if (contrast(theme.onAccent, theme.accent) < 4.5) {
    complete.onAccent =
      contrast("#ffffff", theme.accent) >= 4.5 ? "#ffffff" : "#111111";
  }
  // A pale accent such as yellow is for filling. As text it would turn to mud, so there the
  // text colour is used.
  complete.accentText =
    contrast(theme.accent, theme.ground) < 2.2
      ? complete.ink
      : readable(theme.accent, grounds, 4.6);
  if (!theme.panel || !theme.panelAccent) {
    complete.panel = isDark(theme.ground) ? "#ffffff" : complete.ink;
    complete.panelAccent = theme.ground;
  }
  const { panel, panelAccent } = complete;
  complete.panelInk = contrast("#ffffff", panel) >= 4.5 ? "#ffffff" : "#141414";
  complete.panelMuted = readable(
    mix(complete.panelInk, panel, 0.35),
    [panel],
    4.6,
  );
  complete.panelLine = mix(panel, complete.panelInk, 0.18);
  complete.onPanelAccent = ["#ffffff", panel, "#111111"].sort(
    (a, b) => contrast(b, panelAccent) - contrast(a, panelAccent),
  )[0];
  return complete;
}

/** Turns a library theme into one the user can pick: complete, and with an id of its own. */
export function offerTheme(theme) {
  const weight = Math.min(heaviestWeight(theme.display), theme.weight);
  return completeTheme({ ...theme, id: nextId("t"), lib: theme.id, weight });
}

/** The user's own brand colour in a finished theme, with a strong panel of the same hue. */
export function withBrandColour(theme, brandColour) {
  const [lightness, strength, hue] = toLch(brandColour);
  const branded = { ...theme };
  delete branded.accentText;

  // The brand colour is kept exactly, except on a dark ground where it would disappear.
  const onDark = toLch(theme.ground)[0] < 0.5;
  branded.accent = brandColour;
  if (onDark) {
    for (
      let l = lightness;
      contrast(branded.accent, theme.ground) < 3 && l < 0.95;
      l += 0.02
    ) {
      branded.accent = fromLch(l, strength, hue);
    }
  }

  // Tinted neutrals follow the brand hue at the theme's own lightness, but weakly: a strong
  // tint of a loud colour looks like a stain. Yellow to olive hues turn to mud on dark
  // grounds, so there they are nearly grey.
  const isOlive = hue > 40 && hue < 135;
  const isYellow = hue > 60 && hue < 110;
  const strongestTint = onDark
    ? isOlive
      ? 0.008
      : 0.035
    : isYellow
      ? 0.03
      : 0.016;
  for (const field of ["ground", "surface", "line", "muted", "ink"]) {
    const [l, tint] = toLch(theme[field]);
    if (tint > 0.004) {
      branded[field] = fromLch(
        l,
        Math.min(tint, strongestTint, strength * 0.2),
        hue,
      );
    }
  }

  branded.onAccent =
    ["#FFFFFF", branded.ink, branded.ground].find(
      (colour) => contrast(colour, branded.accent) >= 4.5,
    ) ?? "#111111";

  if (luminance(branded.ground) >= 0.2) {
    branded.panel = fromLch(0.27, Math.min(strength, 0.07), hue);
    branded.panelAccent = fromLch(0.86, Math.min(strength, 0.11), hue);
  }
  return branded;
}
