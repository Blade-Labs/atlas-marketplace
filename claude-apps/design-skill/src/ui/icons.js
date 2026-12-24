// Small icons drawn in one line, and the ones of the readers.
import { create, fromMarkup } from "./dom.js";

const PATHS = {
  Words: "M5 7h14M5 12h14M5 17h9",
  Picture: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01",
  Colours: "M12 3.500c4 4.500 6 7 6 10a6 6 0 0 1-12 0c0-3 2-5.500 6-10z",
  Fonts: "M5 19 12 5l7 14M7.500 14.500h9",
  Logo: "m12 4 2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z",
  folder:
    "M3 7.500A1.500 1.500 0 0 1 4.500 6H9l2 2h8.500A1.500 1.500 0 0 1 21 9.500v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500z",
  plug: "M9 3v5M15 3v5M6.500 8h11v3a5.500 5.500 0 0 1-11 0zM12 16.500V21",
};

const DICE = [
  [8.2, 8.2],
  [15.8, 8.2],
  [12, 12],
  [8.2, 15.8],
  [15.8, 15.8],
];

/** @param {keyof PATHS} name */
export const icon = (name) =>
  fromMarkup(
    `<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path d="${PATHS[name]}"/></svg>`,
  );

/** @param {string} reader  The name of a reader, as in website/readers. */
export const readerIcon = (reader) =>
  create("i", { className: `reader-icon ${reader.toLowerCase()}` });

/** A button that brings other choices by chance. */
export function shuffleButton(about, onclick) {
  const dice = fromMarkup(
    `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4.500"/>${DICE.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.500"/>`).join("")}</svg>`,
  );
  const button = create(
    "button",
    { type: "button", className: "shuffle", title: about, ariaLabel: about },
    dice,
    "Shuffle",
  );
  button.onclick = () => {
    button.classList.add("rolling");
    onclick();
  };
  return button;
}
