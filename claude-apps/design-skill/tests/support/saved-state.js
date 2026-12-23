// What the browser of a user holds who has finished a website and a skill.
import { libraryTheme } from "../../src/theme/library.js";
import { offerTheme } from "../../src/theme/theme.js";

const page = (title) =>
  `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body><h1>${title}</h1><p>Baked this morning.</p></body></html>`;

/** @param {object} [changes]  Values to replace. */
export function finishedState(changes = {}) {
  const theme = offerTheme({ ...libraryTheme("white-green"), idea: "Fresh" });
  const layout = (id, name) => ({
    id,
    name,
    idea: "Best when visitors know what they want",
    best: id === "l1",
    spec: "A wide list on the left.",
    html: page(name),
    busy: false,
  });
  const layouts = [layout("l1", "The shelf"), layout("l2", "The day")];
  return {
    view: "skill",
    brief: "We are a small bakery in Leeds.",
    format: "landing",
    card: { brand: "Hill Bakery" },
    notes: ["Warm and calm"],
    themes: [theme],
    pick: theme.id,
    theme,
    layouts: { landing: layouts },
    layout: { landing: layouts[0] },
    html: { landing: page("Fresh bread") },
    skill: `{"name":"hill-bakery-design","description":"Designs for Hill Bakery.","idea":"Warm and calm."}
=== taste.md
# Taste
- Warm, calm pages.
=== brand.md
# Brand
Neighbours who want bread today.`,
    ...changes,
  };
}
