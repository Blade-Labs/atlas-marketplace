// The first step: the user says what they do and shows what they have.
import { state } from "../../state.js";
import { byId } from "../../ui/dom.js";
import { drawFiles, setUpFiles } from "./files.js";
import { drawStartForm, setUpStartForm } from "./form.js";
import { setUpReaderDialog } from "./reader-dialog.js";
import { drawWebsite, setUpWebsite } from "./website.js";

export function setUpStart() {
  setUpStartForm();
  setUpWebsite();
  setUpReaderDialog();
  setUpFiles();
}

export function drawStart() {
  byId("start").hidden = state.view !== "start";
  if (state.view !== "start") return;
  drawStartForm();
  drawWebsite();
  drawFiles();
}
