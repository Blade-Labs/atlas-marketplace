// Small helpers for text. No page, no state.

/** Makes text safe to place inside HTML. */
export const escapeHtml = (text) =>
  String(text ?? "").replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt()};`,
  );

/** Everything on one line, with single spaces. */
export const oneLine = (text) => String(text).replace(/\s+/g, " ").trim();

/** A name that is safe in file names: "Hill Bakery" becomes "hill-bakery". */
export const slugify = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "my";

/** Today as 2026-01-31. */
export const today = () => new Date().toLocaleDateString("sv");
