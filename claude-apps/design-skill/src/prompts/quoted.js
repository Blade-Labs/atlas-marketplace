/**
 * Words from somewhere else, between marks that they cannot close themselves. A website could
 * otherwise end its own quote and go on as if the app were speaking.
 */
export const quoted = (text) => `"""${text.replace(/"{3,}/g, '"')}"""`;
