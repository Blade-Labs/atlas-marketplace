// The form the user begins with: what they do, and what they need.
import { claude } from "../../claude/connection.js";
import { saveState, session, state } from "../../state.js";
import { byId } from "../../ui/dom.js";
import { isBlank, startOver } from "../flow.js";
import { drawExamples } from "./examples.js";

const SHORTEST_BRIEF = 20;
const TOO_SHORT =
  "Give your website or business name, or say in a few words what you do and for whom.";

const formatChoices = () => [...document.getElementsByName("format")];

export function setUpStartForm() {
  const brief = byId("brief");
  brief.value = state.brief;
  brief.oninput = () => {
    state.brief = brief.value;
    saveState();
  };
  for (const choice of formatChoices()) {
    choice.onchange = () => {
      state.format = choice.value;
      saveState();
      drawExamples();
    };
  }
  byId("start-form").onsubmit = (event) => {
    event.preventDefault();
    const text = brief.value.trim();
    if (text.length < SHORTEST_BRIEF && !session.typedWebsite.trim()) {
      byId("start-message").textContent = TOO_SHORT;
      brief.focus();
      return;
    }
    startOver(text);
  };
}

export function drawStartForm() {
  for (const choice of formatChoices())
    choice.checked = choice.value === state.format;
  byId("begin").disabled = !claude.ask;
  byId("begin-text").textContent = isBlank()
    ? "Find my theme"
    : "Start again with this";
  drawExamples();
}
