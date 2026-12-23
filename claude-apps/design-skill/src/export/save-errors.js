// What went wrong while saving to the user's own storage, in words for the user.
import { oneLine } from "../text.js";

const BY_CODE = {
  needs_reauth:
    "{where} needs you to sign in again: open Settings, then Connectors, in Claude.",
  server_not_connected:
    "{where} is not connected yet: open Settings, then Connectors, in Claude, and connect it.",
  selection_required:
    "You have more than one {where} connector. Choose one in Claude and press again.",
  approval_required:
    "Saving needs your approval in Claude. Press again to be asked.",
  not_in_manifest:
    "This page was not allowed to use {where}. Reload it to be asked again.",
  blocked_by_policy: "Your account does not allow saving to {where} from here.",
  server_unavailable: "{where} did not answer.",
  unknown_form:
    "{where} works differently here than this page expects, so nothing more was written.",
};

/** These are about the connector, which has another name than the storage. */
const ABOUT_CONNECTOR = [
  "needs_reauth",
  "server_not_connected",
  "selection_required",
];

/** The connector does not work in the way this page knows. Nothing is written then. */
export const UNKNOWN_FORM = { code: "unknown_form" };

/** Adds to an error which files were already saved. */
export const withSaved = (error, saved) => ({
  code: error?.code,
  message: error?.message,
  saved,
});

/**
 * @param {{code?: string, message?: string, saved?: string[]}} error
 * @param {{name: string, connector: string}} storage
 */
export function explainSaveError({ code, message, saved }, storage) {
  const where = ABOUT_CONNECTOR.includes(code)
    ? storage.connector
    : storage.name;
  const details = message ? `: ${oneLine(message).slice(0, 160)}` : "";
  const reason = (
    BY_CODE[code] || `{where} could not save it${details}.`
  ).replaceAll("{where}", where);
  const partly = saved?.length
    ? ` ${saved.length} files were saved before it stopped.`
    : "";
  return `${reason}${partly} You can download the folder instead.`;
}
