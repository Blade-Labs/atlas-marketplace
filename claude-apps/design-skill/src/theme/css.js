// A theme as CSS: the only way its values reach a layout or a design.
import { isDark } from "./colour.js";
import { fontStack, fontStylesheet } from "./fonts.js";

const EDGES = {
  line: "1px solid var(--line)",
  shadow: "1px solid transparent",
  flat: "0 solid transparent",
};

function shadow(theme) {
  if (theme.edge !== "shadow") return "none";
  if (isDark(theme.ground)) return "0 18px 50px #0008";
  return "0 1px 2px #0000000f, 0 16px 40px #0000001a";
}

/** The theme as CSS variables. This text is also given to Claude and saved in the skill. */
export const themeVariables = (theme) => `:root{
 --ground:${theme.ground}; --surface:${theme.surface}; --ink:${theme.ink}; --muted:${theme.muted}; --line:${theme.line};
 --accent:${theme.accent}; --on-accent:${theme.onAccent}; --accent-text:${theme.accentText};
 --panel:${theme.panel}; --panel-ink:${theme.panelInk}; --panel-muted:${theme.panelMuted}; --panel-line:${theme.panelLine}; --panel-accent:${theme.panelAccent}; --on-panel-accent:${theme.onPanelAccent};
 --display:${fontStack(theme.display)}; --text:${fontStack(theme.text)}; --display-weight:${theme.weight}; --display-tracking:${theme.tracking}em;
 --radius:${theme.radius}px; --radius-small:${Math.round(theme.radius * 0.6)}px;
 --edge:${EDGES[theme.edge]};
 --shadow:${shadow(theme)};
}`;

/** Puts the variables and the typefaces of a theme into the head of a design. */
export const withTheme = (html, theme) =>
  html.replace(
    /<head[^>]*>/i,
    (head) =>
      `${head}<link rel="stylesheet" href="${fontStylesheet(theme)}"><style id="theme">${themeVariables(theme)}</style>`,
  );
