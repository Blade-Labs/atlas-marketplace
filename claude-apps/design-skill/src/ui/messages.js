// The line on each step that says what went wrong or what to do.
import { state } from "../state.js";
import { byId } from "./dom.js";

const MESSAGE_LINES = { start: "start-message", skill: "skill-message" };

/** The message line of the step the user is on. */
export const currentMessage = () =>
  byId(MESSAGE_LINES[state.view] ?? "work-message");
