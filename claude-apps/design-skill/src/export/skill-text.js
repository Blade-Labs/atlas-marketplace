// The two personal files of the skill, read from Claude's answer.
import { brandName, session, state } from "../state.js";
import { oneLine, slugify } from "../text.js";
import { withoutInvisible } from "./visible-text.js";

/**
 * @typedef {object} SkillText
 * @property {string} name
 * @property {string} description
 * @property {string} idea
 * @property {string} taste  The text of taste.md.
 * @property {string} brand  The text of brand.md.
 */

const ANSWER_FORM =
  /^\s*(?:```\w*\s*)?(\{[^\n]*\})\s*\n=== taste\.md\s*\n([\s\S]*?)\n=== brand\.md\s*\n([\s\S]*)$/;

/** Reads a complete answer. Null if it does not have the form that was asked for. @returns {SkillText | null} */
export function parseSkill(answer) {
  const [, head, taste, brand] = ANSWER_FORM.exec(answer || "") || [];
  if (!head) return null;
  let values;
  try {
    values = JSON.parse(head);
  } catch {
    return null;
  }
  return {
    name: skillName(values.name),
    description:
      descriptionLine(values.description) ||
      "Designs anything people will look at, in this person's taste.",
    idea: oneLine(values.idea || ""),
    taste: `${taste.trim()}\n`,
    brand: `${brand.replace(/\n```\s*$/, "").trim()}\n`,
  };
}

/** Names that Atlas uses for its own skills, and names that Windows allows for no folder. */
const TAKEN_NAMES =
  /^(atlas|look-it-up|save-what-was-decided|report-atlas-problem|con|prn|aux|nul|(com|lpt)\d)$/;

/** Skills only take lowercase letters, numbers and dashes in their name. */
function skillName(name) {
  const safe =
    String(name || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 60)
      .replace(/^-+|-+$/g, "") || "my-design";
  return TAKEN_NAMES.test(safe) ? `${safe}-design` : safe;
}

/** A skill takes at most 1024 characters. Not every app can read an escaped quotation mark. */
const descriptionLine = (text) =>
  oneLine(withoutInvisible(String(text || "")))
    .replace(/"/g, "'")
    .replace(/\\/g, "")
    .slice(0, 1000);

/**
 * The skill as far as it is written, with a line for each file that is still missing.
 * @param {boolean} isWriting
 * @returns {SkillText & {writing: string}} `writing` is the path of the file Claude is on.
 */
function readDraft(draft, isWriting) {
  let head = {};
  try {
    head = JSON.parse(/^\s*(\{[^\n]*\})/.exec(draft)?.[1] || "{}");
  } catch {
    // The first line is not complete yet.
  }
  const taste = /=== taste\.md\s*\n([\s\S]*?)(?=\n===|$)/
    .exec(draft)?.[1]
    ?.trim();
  const brand = /=== brand\.md\s*\n([\s\S]*)$/.exec(draft)?.[1]?.trim();
  const missingTaste = isWriting
    ? "Claude is starting on this file."
    : "Claude writes this file for you when you have picked a layout: what you choose, what you turn down, and why.";
  const missingBrand = isWriting
    ? "Claude writes this file after taste.md."
    : "Claude writes this file for you when you have picked a layout: who it is for, and how your colours, type, pictures and words are used.";
  return {
    name: `${slugify(brandName())}-design`,
    description: oneLine(
      head.description || "Claude writes this line for you.",
    ),
    idea: oneLine(head.idea || ""),
    taste: taste || missingTaste,
    brand: brand || missingBrand,
    writing: brand ? "brand.md" : "taste.md",
  };
}

/** The finished skill, or what there is of it. @param {boolean} isWriting */
export const currentSkill = (isWriting) =>
  parseSkill(state.skill) || readDraft(session.skillDraft, isWriting);
