// Changes to the chosen theme. They cost nothing: the values change and everything is drawn again.
import { state } from "../../state.js";
import {
  COLOUR_FIELDS,
  completeTheme,
  withBrandColour,
} from "../../theme/theme.js";

const themeById = (id) => state.themes.find((theme) => theme.id === id);

/** The offered theme that a part of the user's own mix came from. */
export const colourSource = () => themeById(state.theme.from || state.pick);
const typeSource = () => themeById(state.theme.typeFrom || state.pick);

/** @param {import('../../theme/theme.js').Theme} theme */
export function pickTheme(theme) {
  state.pick = theme.id;
  state.theme = { ...theme };
}

/** Takes the colours or the lettering of another theme. @param {string[]} fields */
export function borrowFrom(theme, fields) {
  const mixed = { ...state.theme };
  for (const field of fields) mixed[field] = theme[field];
  if (fields === COLOUR_FIELDS) {
    mixed.from = theme.id;
    delete mixed.own;
  } else mixed.typeFrom = theme.id;
  state.theme = mixed;

  const [colours, type] = [colourSource(), typeSource()];
  const isMixed = colours.id !== state.pick || type.id !== state.pick;
  mixed.mixed =
    (isMixed
      ? `the colours of ${colours.name} with the type of ${type.name}`
      : "") + (mixed.own ? ` with their own colour ${mixed.own}` : "");
  state.theme = completeTheme(mixed);
}

/** Puts the user's own brand colour into the theme. */
export function setOwnColour(colour) {
  const base = colourSource();
  const branded = withBrandColour(base, colour);
  const mixed = { ...state.theme, own: colour };
  for (const field of COLOUR_FIELDS) mixed[field] = branded[field];
  mixed.mixed = `${base.name} with their own colour ${colour}`;
  state.theme = completeTheme(mixed);
}

export function setCorners(radius) {
  state.theme = { ...state.theme, radius };
}
