// The theme that designs are shown in, and a design with it put in.
import { withLogo } from "../logo/placing.js";
import { state } from "../state.js";
import { withTheme } from "./css.js";
import { libraryTheme } from "./library.js";
import { offerTheme } from "./theme.js";

/** The user's theme, or the likeliest one before they have picked. */
export const shownTheme = () =>
  state.theme ||
  state.themes.find((theme) => theme.best) ||
  state.themes[0] ||
  offerTheme(libraryTheme(state.list[0]?.id));

/**
 * A design as the user sees and keeps it. Designs are stored without theme and logo, so
 * both can still be changed later.
 */
export function dressed(html, theme = shownTheme()) {
  return withTheme(withLogo(html, theme), theme);
}
