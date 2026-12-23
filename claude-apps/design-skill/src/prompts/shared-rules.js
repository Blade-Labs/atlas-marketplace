// Rules that every question about drawing something carries.
import { state } from "../state.js";

/** How to use the theme. The values themselves are put in by the page. */
export const themeRules = `The colours, typefaces and corners are decided. The page already has them as CSS variables on :root, and the fonts are loaded. Use them for everything and define no others:
--ground (page), --surface (cards and panels), --ink, --muted (secondary text), --line (hairlines), --accent (what to press, and the one thing to notice), --on-accent (text on accent), --accent-text (accent used as text), --display and --text (font-family values), --display-weight, --display-tracking (letter-spacing), --radius, --radius-small, --edge (the border of a card), --shadow (the shadow of a card).
--panel is the one strong contrast of this theme. Use it once or twice for a large area that matters, such as the panel around the product, the closing call to action or a cover. On it use only --panel-ink, --panel-muted, --panel-line, --panel-accent (the button there) and --on-panel-accent. Never use it for the header, a menu bar or the background of a repeated card. The rest of the page stays on --ground and --surface.
Write no hex colour, no font name and no @import. For a tint use color-mix(in srgb, var(--accent) 12%, var(--surface)). Only a colour that carries meaning, such as an error or a category, may be mixed in the same way from another hue. The theme may be changed later, light to dark, and everything must still be readable.`;

/** How to place the logo, or nothing if there is none. */
export const logoRules = () =>
  state.logo
    ? `

Their logo is a real image file, ${state.logo.ratio} times as wide as high. Wherever the logo or name of the business belongs as a sign (the header, the cover, the foot), write exactly <img data-logo alt="their name" style="height:34px"> with the height that suits it; on the strong panel write data-logo="panel", on the accent data-logo="accent". The file and a readable version of it are put in for you. Do not write the name again beside it, never draw or imitate it, use no filter or other CSS on it, and show it at most twice.`
    : "";
