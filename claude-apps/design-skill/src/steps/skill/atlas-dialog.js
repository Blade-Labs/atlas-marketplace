// Review the exact online copy and keep its save result with that version.
import { claude } from "../../claude/connection.js";
import { runJob, runningJob } from "../../claude/jobs.js";
import { downloadSkill } from "../../export/download.js";
import { atlasSkill } from "../../export/skill-files.js";
import { brandName, state } from "../../state.js";
import {
  ADDRESS,
  atlasPath,
  checkAtlas,
  saveAtlas,
} from "../../storage/atlas.js";
import { byId, create } from "../../ui/dom.js";

let review = null;
let result = null;

export function drawAtlasSaving(canTake) {
  byId("save-atlas").disabled =
    !canTake || state.stale || (!claude.connectors && !claude.downloads);
  drawResult();
}

// A rewrite can keep the same name. Report only on the version the person sent.
function drawResult() {
  if (
    result &&
    (result.project !== state ||
      result.skill !== state.skill ||
      result.brand !== brandName() ||
      state.stale ||
      runningJob("skill"))
  )
    result = null;
  const outside = byId("atlas-status");
  const text =
    result?.message ?? "Review the Markdown for your online Library.";
  if (outside.textContent !== text) outside.textContent = text;
}

export function setUpAtlasDialog() {
  const dialog = byId("atlas-dialog");
  const verify = byId("atlas-verify");
  const confirm = byId("atlas-confirm");
  byId("save-atlas").onclick = () => {
    dialog.showModal();
    preview();
  };
  const { origin, pathname } = new URL(ADDRESS);
  byId("atlas-address").replaceChildren(origin, create("wbr"), pathname);
  byId("atlas-close").onclick = () => dialog.close();
  dialog.onclose = () => {
    if (dialog.open) return;
    review = null;
    byId("atlas-text").textContent = "";
    byId("atlas-path").textContent = "";
  };
  byId("atlas-retry").onclick = preview;
  byId("atlas-file").onchange = showFile;
  byId("atlas-zip").onclick = async () => {
    const current = review;
    const status = byId("atlas-zip-status");
    try {
      await downloadSkill(current.bundle);
      if (current === review)
        status.textContent =
          "Downloaded. Open the ZIP in Atlas Cloud to review and save it.";
    } catch {
      if (current === review)
        status.textContent = "Download failed. Try again.";
    }
  };
  verify.onchange = () => {
    confirm.disabled = !verify.checked;
  };
  confirm.onclick = () => {
    if (
      dialog.open &&
      !byId("atlas-approval").hidden &&
      review?.target &&
      verify.checked
    )
      runJob(() => submit(review), { slot: "save" });
  };
}

function showFile() {
  const text = byId("atlas-text");
  text.textContent = review.bundle.files[byId("atlas-file").value];
  text.scrollTop = 0;
}

function status(message, { target, install } = {}) {
  byId("atlas-note").textContent = message;
  if (install)
    byId("atlas-note").prepend(
      create(
        "a",
        { href: install, target: "_blank", rel: "noopener noreferrer" },
        "Add Atlas Cloud in Claude",
      ),
      ". ",
    );
  byId("atlas-retry").disabled = false;
  byId("atlas-approval").hidden = !target;
  byId("atlas-verify").checked = false;
  byId("atlas-confirm").disabled = true;
}

async function preview() {
  const bundle = atlasSkill();
  if (!bundle) return byId("atlas-dialog").close();
  const current = { bundle, target: null };
  review = current;
  const paths = Object.keys(bundle.files);
  byId("atlas-path").textContent = atlasPath(bundle);
  byId("atlas-file").replaceChildren(
    ...paths.map((textContent) => create("option", { textContent })),
  );
  showFile();
  byId("atlas-zip-status").textContent = "";
  byId("atlas-zip").disabled = !claude.downloads;
  byId("atlas-confirm").textContent = `Save ${paths.length} files`;
  const values = Object.values(bundle.files);
  if (
    paths.length > 32 ||
    values.some(
      (text) => text.includes("\0") || new Blob([text]).size > 48 * 1024,
    ) ||
    new Blob([JSON.stringify(bundle.files)]).size > 200 * 1024
  ) {
    byId("atlas-zip").disabled = true;
    return status(
      "Check the text and size. Atlas accepts 32 Markdown files up to 48 KiB each and 200 KiB in total.",
    );
  }
  status("Checking Atlas Cloud in Claude…");
  byId("atlas-retry").disabled = true;
  const { target, issue, install } = await checkAtlas();
  if (current !== review) return;
  current.target = target;
  status(issue || "Check for private details before sending these files.", {
    target,
    install,
  });
}

async function submit(current) {
  const { bundle } = current;
  const dialog = byId("atlas-dialog");
  status("Checking your connector again…");
  byId("atlas-retry").disabled = true;
  const { connector, target, issue, install } = await checkAtlas();
  if (!dialog.open || current !== review) return;
  if (issue) return status(issue, { install });
  if (
    target !== current.target ||
    JSON.stringify(atlasSkill()) !== JSON.stringify(bundle)
  )
    return status(
      "The connection or skill changed. Check again to review before saving.",
    );
  const sent = {
    project: state,
    skill: state.skill,
    brand: brandName(),
    message: "Saving to Atlas Cloud…",
  };
  result = sent;
  drawResult();
  byId("atlas-note").textContent = sent.message;
  const problem = await saveAtlas(connector, bundle);
  sent.message =
    problem ||
    `Saved. In a new Claude chat, ask “Read ${atlasPath(bundle)} in Atlas Cloud and use it to design a deck.”`;
  drawResult();
  if (current !== review) return;
  if (problem) return status(problem);
  dialog.close();
}
