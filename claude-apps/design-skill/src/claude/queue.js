// Claude answers only a few questions of one user at a time. So what the user waits for goes
// first, and previews never take every place.

const MAX_RUNNING = 3;
const MAX_PREVIEWS = 2;

/** How soon a question is asked when others are waiting. */
export const RANK = { now: 0, preview: 1, later: 2 };

/**
 * Wraps Claude so that questions wait for their turn.
 * @param {(prompt: string, options: object) => Promise<{text: string}>} ask
 * @returns {(prompt: string, options?: object) => Promise<{text: string}>} Takes `rank` as one
 *   more option. A question that was stopped fails with the code 'cancelled'.
 */
export function takeTurns(ask) {
  const waiting = [];
  let running = 0;
  let previews = 0;

  function startNext() {
    waiting.sort((a, b) => a.rank - b.rank);
    for (let i = 0; i < waiting.length && running < MAX_RUNNING;) {
      const question = waiting[i];
      if (question.rank === RANK.preview && previews >= MAX_PREVIEWS) {
        i++;
        continue;
      }
      waiting.splice(i, 1);
      running++;
      if (question.rank === RANK.preview) previews++;
      question.start();
    }
  }

  const turn = (rank, signal) =>
    new Promise((start, stop) => {
      const question = { rank, start };
      waiting.push(question);
      const leave = () => {
        const place = waiting.indexOf(question);
        if (place < 0) return;
        waiting.splice(place, 1);
        stop({ code: "cancelled" });
      };
      signal?.addEventListener("abort", leave, { once: true });
      startNext();
    });

  return async (prompt, { rank = RANK.now, ...options } = {}) => {
    await turn(rank, options.signal);
    try {
      return await ask(prompt, options);
    } catch (error) {
      throw options.signal?.aborted ? { code: "cancelled" } : error;
    } finally {
      running--;
      if (rank === RANK.preview) previews--;
      startNext();
    }
  };
}
