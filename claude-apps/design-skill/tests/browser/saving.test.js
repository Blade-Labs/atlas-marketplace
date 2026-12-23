import assert from "node:assert/strict";
import { test } from "node:test";
import { withApp } from "../support/app.js";
import { finishedState } from "../support/saved-state.js";

const FOLDER = "application/vnd.google-apps.folder";
const state = finishedState();

const driveFiles = (app) => app.page.evaluate(() => standIn.googleDrive);

async function saveToGoogle(app) {
  await app.$("#save-google").click();
  return app.waitForMessage("#google-status", /Saved \d+ files|stopped|not/);
}

/** Every folder above a file, up to the drive. */
function foldersAbove(file, files) {
  const parent = files.find(({ id }) => id === file.parentId);
  return parent ? [parent, ...foldersAbove(parent, files)] : [];
}

test("the rules for AI apps can be read before saving and are named after it", () =>
  withApp(
    async (app) => {
      await app.button("library-rules.md").click();
      await app.sees("#file-body", "Rules for AI apps");
      await app.sees("#file-about", "Standing rules");
      const message = await saveToGoogle(app);
      assert.match(message, /library-rules\.md/);
    },
    { state },
  ));

test("a folder that somebody else shared is never written to", () =>
  withApp(
    async (app) => {
      await app.setStandIn((standIn, type) => {
        standIn.googleDrive = [
          {
            id: "theirs",
            title: "My Atlas",
            mimeType: type,
            owner: "other@example.com",
            parentId: "x",
          },
          {
            id: "unclear",
            title: "My Atlas",
            mimeType: type,
            parentId: "root",
          },
        ];
      }, FOLDER);
      await saveToGoogle(app);
      const files = await driveFiles(app);
      const saved = files.filter(({ content }) => content);
      assert.ok(saved.length > 15);
      for (const file of saved) {
        const ids = foldersAbove(file, files).map(({ id }) => id);
        assert.ok(
          !ids.includes("theirs") && !ids.includes("unclear"),
          file.title,
        );
      }
    },
    { state },
  ));

test("the user's own folder is used again, but not a folder of others in it", () =>
  withApp(
    async (app) => {
      await app.setStandIn((standIn, type) => {
        const own = { mimeType: type, owner: "user@example.com" };
        standIn.googleDrive = [
          { ...own, id: "mine", title: "My Atlas", parentId: "root" },
          { ...own, id: "elsewhere", title: "sources", parentId: "root" },
          {
            id: "theirs",
            title: "sources",
            mimeType: type,
            owner: "other@example.com",
            parentId: "mine",
          },
        ];
      }, FOLDER);
      await saveToGoogle(app);
      const files = await driveFiles(app);
      const parents = new Set(files.map(({ parentId }) => parentId));
      assert.ok(parents.has("mine"));
      assert.ok(!parents.has("theirs") && !parents.has("elsewhere"));
      assert.equal(files.filter(({ title }) => title === "My Atlas").length, 1);
    },
    { state },
  ));

test("a second save to OneDrive keeps the first", () =>
  withApp(
    async (app) => {
      for (const times of [1, 2]) {
        await app.$("#save-onedrive:enabled").click();
        await app.waitForMessage("#onedrive-status", /Saved \d+ files/);
        const skills = await app.page.evaluate(
          () =>
            standIn.oneDrive.filter(
              ({ name, folder }) => folder && /^hill-bakery-design/.test(name),
            ).length,
        );
        assert.equal(skills, times);
        await app.page.evaluate(
          () => (document.getElementById("onedrive-status").textContent = ""),
        );
      }
    },
    { state },
  ));

test("an account that is not connected is told what to do", () =>
  withApp(
    async (app) => {
      await app.setStandIn((standIn) => {
        standIn.connectorErrors["Microsoft 365"] = "server_not_connected";
      });
      await app.$("#save-onedrive").click();
      await app.sees("#onedrive-status", "open Settings, then Connectors");
    },
    { state },
  ));
