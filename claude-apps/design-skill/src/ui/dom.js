// Small helpers for the page.

/** @returns {any} */
export const byId = (id) => document.getElementById(id);

/** Creates an element: create('p', { className: 'small' }, 'Text', otherElement). */
export function create(tag, properties = {}, ...children) {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
}

/** @param {string} label @param {() => void} onclick @param {string} [className] */
export const button = (label, onclick, className = "") =>
  create("button", { type: "button", textContent: label, onclick, className });

/** Creates an element from fixed markup, such as an icon. Never from words of users or Claude. */
export function fromMarkup(markup) {
  const template = document.createElement("template");
  template.innerHTML = markup.trim();
  return template.content.firstElementChild;
}

export const prefersReducedMotion = () =>
  matchMedia("(prefers-reduced-motion:reduce)").matches;

/** Moves the keyboard to an element without moving the page. */
export const focusQuietly = (element) =>
  element?.focus({ preventScroll: true });

/** A small bar that moves while something is being made. */
export const progressBar = () =>
  create("span", { className: "progress" }, create("i"));
