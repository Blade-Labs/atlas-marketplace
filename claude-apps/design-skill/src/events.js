// The few signals that travel upwards. Work deep inside the app says that something
// changed; the screens listen. This way no service has to import a screen.

/**
 * 'change'  something in the state is different: draw the page again
 * 'second'  one more second has passed while Claude works: update the step bar
 * 'draft'   more of the skill has been written: update the skill reader
 * 'viewer'  the full-size viewer opened, closed or had a part pointed at
 * 'website' more is known about the user's website
 * @typedef {'change' | 'second' | 'draft' | 'viewer' | 'website'} EventName
 */

const listeners = new Map();

/** @param {EventName} name @param {() => void} listener */
export function on(name, listener) {
  listeners.set(name, [...(listeners.get(name) ?? []), listener]);
}

/** Runs the listeners at once, before the next line of the caller. @param {EventName} name */
export function emit(name) {
  for (const listener of listeners.get(name) ?? []) listener();
}

/** The common one: draw the page again. */
export const redraw = () => emit("change");
