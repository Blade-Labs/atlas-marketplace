// What Claude takes from the user's own words, shown while the themes are being chosen.
import { state } from "../state.js";
import { quoted } from "./quoted.js";

export const readingPrompt =
  () => `You are a designer listening to a client. They told you about themselves:
${quoted(state.brief.slice(0, 12000))}

Pull out the words that should change the design. Reply with one JSON object per line and nothing else, 4 to 6 lines, the most telling first:
{"said":"their exact words, copied letter for letter, 1 to 7 words","means":"what you will do about it in the design, concrete, at most 16 words, starting with a verb"}
Then, only if something important is missing, one last line:
{"said":"","means":"what they did not say, and what you will assume, at most 20 words"}
Never explain what a word means in general. Write "means" in their language.`;
