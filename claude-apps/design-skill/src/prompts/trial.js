// Tries the skill: a fresh Claude gets only its files and makes something with them.
import { logoRules } from "./shared-rules.js";

/** @param {[string, string][]} files  Path and text of each file. @param {string} task */
export function trialPrompt(files, task) {
  const skill = files
    .map(([path, text]) => `=== ${path}\n${text}`)
    .join("\n\n");
  return `${skill}

---
You have only the skill above, all its files. Start with SKILL.md, the router. Follow it to make this: ${task}
Deliver it as one complete HTML document on a sheet exactly 794px wide and 1123px high: if the piece has another shape, centre it on a plain ground of the sheet. No JavaScript, no images from the web, links are href="#".${logoRules()} Where a fact is missing leave a clear blank line or a word in square brackets, never invent it. Under 14000 characters. Reply with only the HTML, starting with <!DOCTYPE html>.`;
}
