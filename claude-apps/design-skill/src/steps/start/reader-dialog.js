// The window where the user chooses what opens their website.
import { claude } from "../../claude/connection.js";
import { state } from "../../state.js";
import { byId, create } from "../../ui/dom.js";
import { icon, readerIcon } from "../../ui/icons.js";
import {
  READERS,
  chooseReader,
  chosenReader,
} from "../../website/chosen-reader.js";

/** The list of connectors may take a while. The window does not wait longer than this. */
const LONGEST_WAIT = 1500;

/** What to go on with once a reader is chosen. */
let continueWith = null;

/** @param {(() => void) | null} [next]  Runs after the user has chosen. */
export async function openReaderDialog(next = null) {
  continueWith = next;
  const connected = await connectedReaders();
  byId("reader-list").replaceChildren(
    ...READERS.map((reader) => readerItem(reader, connected.has(reader.name))),
  );
  if (!byId("reader-dialog").open) byId("reader-dialog").showModal();
}

export function setUpReaderDialog() {
  const dialog = byId("reader-dialog");
  byId("reader-close").onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
  // Back from connecting one in another tab: show what is connected now.
  addEventListener("focus", () => {
    if (dialog.open) openReaderDialog(continueWith);
  });
  drawReaderButton();
}

/** The button beside the website field that opens this window. */
function drawReaderButton() {
  const reader = chosenReader();
  const button = byId("choose-reader");
  button
    .querySelector(".reader-icon, .icon")
    .replaceWith(reader ? readerIcon(reader.name) : icon("plug"));
  button.querySelector("span").textContent = reader?.name || "Connect";
  button.title = reader
    ? `Opens websites with ${reader.name}. Press to change.`
    : "Choose what opens your website";
}

/** @returns {Promise<Set<string>>} */
async function connectedReaders() {
  const timeUp = new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT));
  const list = await Promise.race([
    claude.connectors?.listTools().catch(() => null),
    timeUp,
  ]);
  const isReady = ({ authStatus, tools }) =>
    authStatus === "connected" && tools?.length;
  return new Set(
    (list?.servers || []).filter(isReady).map(({ server }) => server),
  );
}

function readerItem(reader, isConnected) {
  const isChosen = reader === chosenReader();
  const button = create(
    "button",
    {
      type: "button",
      className: isChosen ? "reader-option on" : "reader-option",
      ariaPressed: String(isChosen),
      onclick: () => pick(reader),
    },
    readerIcon(reader.name),
    create("b", { textContent: reader.name }),
    ...(isConnected ? [create("em", { textContent: "Connected" })] : []),
    create("span", { textContent: reader.description }),
    create("span", { className: "gives" }, ...reader.gives.map(ability)),
  );
  return create(
    "li",
    {},
    button,
    ...(isConnected ? [] : [connectLink(reader)]),
  );
}

const ability = (name) => create("i", {}, icon(name), name);

const connectLink = (reader) =>
  create(
    "a",
    { href: reader.connectUrl, target: "_blank", rel: "noopener" },
    icon("plug"),
    "Connect",
  );

function pick(reader) {
  chooseReader(reader);
  const next = continueWith;
  continueWith = null;
  byId("reader-dialog").close();
  drawReaderButton();
  next?.();
}
