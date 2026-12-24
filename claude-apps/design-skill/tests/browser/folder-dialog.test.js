import assert from "node:assert/strict";
import { test } from "node:test";
import { withApp } from "../support/app.js";
import { googleFiles, oneDriveFiles, savedPaths } from "../support/drives.js";
import { finishedState } from "../support/saved-state.js";

const state = finishedState();

/** Opens the window for Google Drive with these paths in the drive. */
function withGoogle(paths, run, { whose, savedState = state } = {}) {
  return withApp(
    async (app) => {
      await app.setStandIn(
        (standIn, files) => {
          standIn.googleDrive = files;
        },
        googleFiles(paths, whose),
      );
      await app.$("#save-google").click();
      await run(app);
    },
    { state: savedState },
  );
}

const goesTo = (app, path) => app.sees("#folder-goes-to", `Goes to ${path}`);
const enter = (app, name) =>
  app.$("#folder-list").getByRole("button", { name, exact: true }).click();
const buttonSays = (app) => app.$("#folder-save").innerText();
const folders = (app) => app.$("#folder-list button").allInnerTexts();

/** Presses the main button and gives the paths of the files that are new. */
async function save(app) {
  await app.$("#folder-save:enabled").click();
  const message = await app.waitForMessage("#google-status", /^Saved/);
  const files = await app.page.evaluate(() => standIn.googleDrive);
  const added = savedPaths(files.filter(({ content }) => content !== "b2xk"));
  return { message, added };
}

test("nothing is written before the user has chosen", () =>
  withGoogle(["Work/"], async (app) => {
    await goesTo(app, "My Drive › My Atlas");
    await app.$("#folder-list button").first().click();
    await goesTo(app, "My Drive › Work › My Atlas");
    await app.page.keyboard.press("Escape");
    await app.$("#folder-dialog").waitFor({ state: "hidden" });
    const tools = await app.page.evaluate(() =>
      standIn.connectorCalls.map(({ tool }) => tool),
    );
    assert.ok(tools.length && tools.every((tool) => tool === "search_files"));
    assert.ok(await app.$("#save-google").isEnabled());
  }));

test("into folders and back, and a new My Atlas where the user is", () =>
  withGoogle(["Work/Clients/", "Work/plan.md", "Home/"], async (app) => {
    await goesTo(app, "My Drive › My Atlas");
    assert.deepEqual(await folders(app), ["Home", "Work"]);
    await enter(app, "Work");
    await enter(app, "Clients");
    await goesTo(app, "My Drive › Work › Clients › My Atlas");
    await app.$("#folder-trail").getByRole("button", { name: "Work" }).click();
    await goesTo(app, "My Drive › Work › My Atlas");
    assert.deepEqual(await folders(app), ["Clients"]);
    assert.equal(await buttonSays(app), "Make My Atlas here");
    const { message, added } = await save(app);
    assert.match(message, /in My Drive › Work › My Atlas:/);
    assert.ok(added.length > 15);
    assert.ok(added.every((path) => path.startsWith("Work/My Atlas/")));
    const link = await app.$("#google-status a").getAttribute("href");
    assert.match(link, /^https:\/\/drive\.google\.com\//);
  }));

test("a My Atlas in the folder is added to", () =>
  withGoogle(["Work/My Atlas/a.md"], async (app) => {
    await enter(app, "Work");
    await goesTo(app, "My Drive › Work › My Atlas");
    assert.equal(await buttonSays(app), "Add to My Atlas");
    const { added } = await save(app);
    assert.ok(added.includes("Work/My Atlas/AGENTS.md"));
  }));

for (const [what, paths] of Object.entries({
  "skills for AI apps": ["Library/.agents/skills/a/SKILL.md"],
  "the history of Atlas": ["Library/.atlas/"],
  "rules and sources": ["Library/AGENTS.md", "Library/sources/a.md"],
})) {
  test(`a folder with ${what} is filled itself`, () =>
    withGoogle(paths, async (app) => {
      await enter(app, "Library");
      await app.sees("#folder-save", "Add to Library");
      const { added } = await save(app);
      assert.ok(added.every((path) => path.startsWith("Library/")));
      assert.ok(!added.some((path) => path.includes("My Atlas")));
    }));
}

test("a My Atlas elsewhere is offered first, with one press", () =>
  withGoogle(["Work/2026/My Atlas/a.md", "Home/My Atlas/"], async (app) => {
    await app.sees("#folder-found", "You already have a My Atlas");
    await app.sees("#folder-found", "My Drive › … › My Atlas");
    await app.sees("#folder-found", "My Drive › Home › My Atlas");
    assert.equal(await buttonSays(app), "Make another My Atlas here");
    await app.$(".folder-found-one").first().click();
    await app.waitForMessage("#google-status", /^Saved/);
    const files = await app.page.evaluate(() => standIn.googleDrive);
    assert.ok(savedPaths(files).includes("Work/2026/My Atlas/AGENTS.md"));
    assert.equal(files.filter(({ title }) => title === "My Atlas").length, 2);
  }));

test("folders of others, and folders without an owner, are not offered", () =>
  withGoogle(
    ["Home/"],
    async (app) => {
      await goesTo(app, "My Drive › My Atlas");
      assert.deepEqual(await folders(app), ["Home"]);
      assert.ok(await app.$("#folder-found").isHidden());
      assert.equal(await buttonSays(app), "Make My Atlas here");
      await save(app);
      const files = await app.page.evaluate(() => standIn.googleDrive);
      const theirs = files.filter(({ parentId }) =>
        ["id:My Atlas", "id:Team/My Atlas"].includes(parentId),
      );
      assert.deepEqual(theirs, []);
    },
    { whose: { others: ["Team", "Team/My Atlas"], unclear: ["My Atlas"] } },
  ));

test("many folders come in several answers and are sorted", () =>
  withGoogle(
    Array.from({ length: 25 }, (_, i) => `Project ${25 - i}/`),
    async (app) => {
      await app.sees("#folder-note", "25 folders");
      const names = await folders(app);
      assert.deepEqual([names[1], names[24]], ["Project 2", "Project 25"]);
      const box = await app.$("#folder-dialog").boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= 800);
    },
  ));

test("the place of the last time is opened again, unless it is gone", () =>
  withGoogle(["Work/My Atlas/a.md"], async (app) => {
    await enter(app, "Work");
    await goesTo(app, "My Drive › Work › My Atlas");
    await save(app);
    await app.page.reload();
    await app.settled();
    const reopen = async (paths) => {
      await app.setStandIn((standIn, files) => {
        standIn.googleDrive = files;
      }, googleFiles(paths));
      await app.$("#save-google:enabled").click();
    };
    await reopen(["Work/My Atlas/a.md"]);
    await goesTo(app, "My Drive › Work › My Atlas");
    await app.sees("#folder-trail b", "My Atlas");
    await app.$("#folder-close").click();
    await reopen(["Work/"]);
    await goesTo(app, "My Drive › My Atlas");
    assert.equal(await buttonSays(app), "Make My Atlas here");
  }));

test("a place saved in another form is not used", () =>
  withGoogle(
    [],
    async (app) => {
      await app.sees("#folder-note", "No folders of yours in here");
      await goesTo(app, "My Drive › My Atlas");
    },
    {
      savedState: finishedState({
        savedIn: { "Google Drive": [{ name: "Work" }] },
      }),
    },
  ));

test("where folders cannot be shown the top is still offered", () =>
  withApp(
    async (app) => {
      await app.setStandIn((standIn) => {
        standIn.connectorErrors["Google Drive"] = "tool_error";
      });
      await app.$("#save-google").click();
      await app.sees("#folder-note", "Your folders cannot be shown here");
      await goesTo(app, "My Drive › My Atlas");
      assert.equal(await buttonSays(app), "Make My Atlas here");
    },
    { state },
  ));

test("an account that is not connected is told what to do, and can go on", () =>
  withApp(
    async (app) => {
      await app.setStandIn((standIn) => {
        standIn.connectorErrors["Microsoft 365"] = "server_not_connected";
      });
      await app.$("#save-onedrive").click();
      await app.sees("#folder-note", "open Settings, then Connectors");
      assert.ok(await app.$("#folder-save").isHidden());
      await app.setStandIn((standIn) => {
        standIn.connectorErrors = {};
      });
      await app.button("Try again").click();
      await goesTo(app, "OneDrive › My Atlas");
    },
    { state },
  ));

test("OneDrive: folders that lie in the drive of others are not offered", () =>
  withApp(
    async (app) => {
      await app.setStandIn(
        (standIn, files) => {
          standIn.oneDrive = files;
        },
        [
          ...oneDriveFiles(["Work/", "notes.md"]),
          {
            id: "T1",
            parent: "",
            name: "My Atlas",
            folder: true,
            drive: "theirs",
          },
        ],
      );
      await app.$("#save-onedrive").click();
      await goesTo(app, "OneDrive › My Atlas");
      assert.deepEqual(await folders(app), ["Work"]);
      assert.equal(await buttonSays(app), "Make My Atlas here");
    },
    { state },
  ));

test("while a folder is read nothing can be saved, and only the last press counts", () =>
  withGoogle(["Work/", "Home/"], async (app) => {
    await goesTo(app, "My Drive › My Atlas");
    await app.setStandIn((standIn) => standIn.held.add("Google Drive"));
    await enter(app, "Work");
    await app.sees("#folder-note", "Looking in Work");
    assert.ok(await app.$("#folder-save").isDisabled());
    const focused = () =>
      app.page.evaluate(() => document.activeElement.textContent);
    assert.equal(await focused(), "Work");
    await app
      .$("#folder-trail")
      .getByRole("button", { name: "My Drive" })
      .click();
    await app.setStandIn((standIn) => standIn.release("Google Drive"));
    await goesTo(app, "My Drive › My Atlas");
    assert.deepEqual(await folders(app), ["Home", "Work"]);
  }));
