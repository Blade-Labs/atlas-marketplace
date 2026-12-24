// Characters that nobody can see. They can hide an instruction from the person who reads a file,
// so Atlas refuses a skill that holds one.
const INVISIBLE =
  /[\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF\u{E0000}-\u{E007F}]/gu;

export const withoutInvisible = (text) => text.replace(INVISIBLE, "");

/**
 * In a design they may matter, as in an emoji made of two. There they are written out, so the
 * design looks the same. Styles cannot hold that form, and do without them.
 * @param {string} html
 */
export const withInvisibleWrittenOut = (html) =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, withoutInvisible)
    .replace(INVISIBLE, (character) => `&#${character.codePointAt(0)};`);
