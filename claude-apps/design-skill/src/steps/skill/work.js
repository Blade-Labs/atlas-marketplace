// Claude writes down the user's taste as a skill.
import { ask } from "../../claude/answers.js";
import { runningJob } from "../../claude/jobs.js";
import { RANK } from "../../claude/queue.js";
import { emit } from "../../events.js";
import { parseSkill } from "../../export/skill-text.js";
import { skillPrompt } from "../../prompts/skill.js";
import { session, state } from "../../state.js";

/** The page is not drawn more often than this while the skill is written. */
const DRAW_EVERY = 350;

/** The skill has to follow what the user just changed. */
export function markSkillStale() {
  state.stale = !!(state.skill || runningJob("skill"));
}

/** @param {string} previous  The skill as it was, or ''. @param {string} [complaint] */
export async function makeSkill(previous, complaint) {
  let drawnAt = 0;
  const text = await ask(skillPrompt(previous, complaint), {
    step: "skill",
    modelTier: "complex",
    rank: RANK.later,
    onText({ text: draft }) {
      session.skillDraft = draft;
      if (state.skill || Date.now() - drawnAt <= DRAW_EVERY) return;
      drawnAt = Date.now();
      emit("draft");
    },
  });
  if (!parseSkill(text)) throw { code: "upstream_error" };
  state.skill = text;
}
