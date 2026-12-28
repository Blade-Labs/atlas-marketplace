// Taking the skill along: as a download, or into the user's own storage.
import { claude } from "../../claude/connection.js";
import { runJob } from "../../claude/jobs.js";
import { downloadFolder, downloadSkill } from "../../export/download.js";
import { LIBRARY_RULES } from "../../export/guides.js";
import { state } from "../../state.js";
import { googleDrive } from "../../storage/google-drive.js";
import { oneDrive } from "../../storage/onedrive.js";
import { explainSaveError } from "../../storage/save-errors.js";
import { saveWork } from "../../storage/save-work.js";
import { pathText, readTrail, safeLink } from "../../storage/storage.js";
import { byId, create } from "../../ui/dom.js";
import { drawAtlasSaving, setUpAtlasDialog } from "./atlas-dialog.js";
import { chooseFolder, setUpFolderDialog } from "./folder-dialog.js";

const STORAGES = [
  { storage: oneDrive, button: "save-onedrive", status: "onedrive-status" },
  { storage: googleDrive, button: "save-google", status: "google-status" },
];

const DOWNLOADS = [
  {
    download: downloadSkill,
    button: "download-skill",
    status: "skill-status",
    done: "Downloaded. In Claude, open Customize, then Skills, and add this file.",
  },
  {
    download: downloadFolder,
    button: "save-zip",
    status: "zip-status",
    done: "Downloaded. Unzip it. Your skill is in its folder .agents, which a Mac hides: press Command, Shift and the full stop to see it. If you already have a My Atlas, copy the new files into the same folders there, those in .agents too. Do not replace a whole folder or your own AGENTS.md.",
  },
];

export function setUpSaving() {
  setUpAtlasDialog();
  setUpFolderDialog();
  for (const { storage, button, status } of STORAGES) {
    byId(button).onclick = async () => {
      const last = readTrail(storage, state.savedIn[storage.name]);
      const trail = await chooseFolder(storage, last);
      if (trail) runJob(() => saveTo(storage, trail, status), { slot: "save" });
    };
  }
  for (const { download, button, status, done } of DOWNLOADS) {
    byId(button).onclick = async () => {
      try {
        await download();
        tell(status, done);
      } catch {
        tell(status, "It was not saved. Press again to try once more.", true);
      }
    };
  }
  byId("download-skill-again").onclick = () => byId("download-skill").click();
}

/** @param {boolean} canTake  The skill is complete and nothing is being saved. */
export function drawSaving(canTake) {
  drawAtlasSaving(canTake);
  for (const { button, status } of STORAGES) {
    byId(button).disabled = !canTake || !claude.connectors;
    byId(status).hidden = !claude.connectors;
  }
  for (const id of ["save-zip", "download-skill", "download-skill-again"]) {
    byId(id).disabled = !canTake || !claude.downloads;
  }
}

async function saveTo(storage, chosen, status) {
  tell(status, "");
  const remember = (trail) => (state.savedIn[storage.name] = trail);
  try {
    const { paths, trail } = await saveWork(storage, chosen, (message) =>
      tell(status, message),
    );
    remember(trail);
    const rules = paths.includes(LIBRARY_RULES)
      ? " Also AGENTS.md, standing rules for your AI apps."
      : "";
    tell(
      status,
      `Saved ${paths.length} files in ${pathText(trail)}: your work and your skill.${rules}`,
    );
    const link = safeLink(storage, trail.at(-1));
    if (link) byId(status).append(" ", linkTo(link));
  } catch (error) {
    // The next try goes on in the folder that was just made.
    if (error.trail) remember(error.trail);
    tell(status, explainSaveError(error, storage), true);
  }
}

const linkTo = (href) =>
  create("a", {
    href,
    target: "_blank",
    rel: "noopener",
    textContent: "Open the folder",
  });

function tell(id, text, isError = false) {
  byId(id).className = isError ? "small error" : "small";
  byId(id).textContent = text;
}
