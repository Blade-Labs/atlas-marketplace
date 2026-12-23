// Puts the user's logo into designs. A design only says where the logo goes, with
// <img data-logo>. The file itself is put in when the design is shown or saved.
import { brandName, state } from "../state.js";
import { escapeHtml } from "../text.js";
import { contrast } from "../theme/colour.js";

const WHITE = "#ffffff";
const BLACK = "#141414";

/** Below this contrast a part of the logo is lost on its ground. */
const LOST = 1.9;

const shareLost = (colours, ground) =>
  colours.length
    ? colours.filter((colour) => contrast(colour, ground) < LOST).length /
      colours.length
    : 0;

/** How much of the logo cannot be seen on this ground: 0 is nothing, 1 is all of it. */
export const lostOn = (logo, ground) =>
  shareLost(
    logo.ink.map(([colour]) => colour),
    ground,
  );

/** A plain ground the logo can be read on. */
export function groundFor(logo) {
  if (lostOn(logo, WHITE) < 0.1) return WHITE;
  if (logo.ground && lostOn(logo, logo.ground) < 0.1) return logo.ground;
  return BLACK;
}

/**
 * The version that can be read on this colour. Only black, white and grey parts are ever
 * turned; a logo in several colours gets its own plain plate instead.
 * @returns {{src: string, plate?: string}}
 */
function versionFor(logo, ground) {
  if (lostOn(logo, ground) < 0.07) return { src: logo.src };

  const shade =
    contrast("#fafafa", ground) > contrast(BLACK, ground) ? "light" : "dark";
  const coloured = logo.ink
    .filter(([, grey]) => !grey)
    .map(([colour]) => colour);
  const stillLost = logo.one ? 0 : shareLost(coloured, ground);
  if (logo[shade] && stillLost < 0.07) return { src: logo[shade] };

  if (logo.ground && lostOn(logo, logo.ground) < 0.1)
    return { src: logo.src, plate: logo.ground };
  return { src: logo.src, plate: lostOn(logo, WHITE) < 0.1 ? WHITE : BLACK };
}

/** Fills every place for a logo. Without a logo the written name stands there. */
export const withLogo = (html, theme) =>
  html.replace(/<img\b[^>]*\sdata-logo\b[^>]*>/gi, (tag) =>
    logoTag(tag, theme),
  );

function logoTag(tag, theme) {
  const attribute = (name) =>
    (new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, "i").exec(tag) || [])[1] || "";
  const place = attribute("data-logo");
  const name = attribute("alt") || escapeHtml(brandName());
  const style = attribute("style");
  if (!state.logo) {
    return `<span data-logo="${place}" class="${attribute("class")}" style="font-weight:700;white-space:nowrap">${name}</span>`;
  }

  const grounds = {
    panel: theme.panel,
    accent: theme.accent,
    surface: theme.surface,
  };
  const { src, plate } = versionFor(state.logo, grounds[place] || theme.ground);
  const height =
    +(/height\s*:\s*(\d+)px/i.exec(style) || [])[1] ||
    +attribute("height") ||
    34;
  // Only the height is Claude's to choose. Anything else could bend or recolour the logo.
  const keptStyle = style.replace(
    /(^|;)\s*(width|height|filter|background[a-z-]*|object-fit)\s*:[^;]*/gi,
    "",
  );
  const plateStyle = plate
    ? `;background:${plate};padding:${Math.round(height * 0.22)}px ${Math.round(height * 0.32)}px;border-radius:${Math.round(height * 0.18)}px;box-sizing:content-box`
    : "";
  return `<img data-logo="${place}" class="${attribute("class")}" alt="${name}" src="${src}" style="${keptStyle};height:${height}px;width:auto;max-width:100%;object-fit:contain;filter:none${plateStyle}">`;
}
