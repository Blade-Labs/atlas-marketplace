// Taking the skill along: as a download, or into the user's own storage.
import { claude } from "../../claude/connection.js";
import { runJob } from "../../claude/jobs.js";
import { downloadFolder, downloadSkill } from "../../export/download.js";
import { saveToGoogleDrive } from "../../export/google-drive.js";
import { LIBRARY_RULES } from "../../export/guides.js";
import { saveToOneDrive } from "../../export/onedrive.js";
import { explainSaveError } from "../../export/save-errors.js";
import { byId } from "../../ui/dom.js";

const STORAGES = [
  {
    name: "OneDrive",
    connector: "Microsoft 365",
    save: saveToOneDrive,
    button: "save-onedrive",
    status: "onedrive-status",
  },
  {
    name: "Google Drive",
    connector: "Google Drive",
    save: saveToGoogleDrive,
    button: "save-google",
    status: "google-status",
  },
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
  for (const storage of STORAGES) {
    byId(storage.button).onclick = () =>
      runJob(() => saveTo(storage), { slot: "save" });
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
  for (const { button, status } of STORAGES) {
    byId(button).disabled = !canTake;
    byId(status).hidden = !claude.connectors;
  }
  for (const id of ["save-zip", "download-skill", "download-skill-again"]) {
    byId(id).disabled = !canTake || !claude.downloads;
  }
}

async function saveTo(storage) {
  const { name, save, button, status } = storage;
  tell(status, "");
  try {
    const saved = await save((message) => tell(status, message));
    const rules = saved.includes(LIBRARY_RULES)
      ? " Also AGENTS.md, standing rules for your AI apps."
      : "";
    tell(
      status,
      `Saved ${saved.length} files in the folder My Atlas in your ${name}: your work and your skill.${rules}`,
    );
    byId(button).textContent = `Save to ${name} again`;
  } catch (error) {
    tell(status, explainSaveError(error, storage), true);
  }
}

function tell(id, text, isError = false) {
  byId(id).className = isError ? "small error" : "small";
  byId(id).textContent = text;
}
