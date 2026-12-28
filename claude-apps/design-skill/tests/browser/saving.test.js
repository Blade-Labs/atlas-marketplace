import assert from "node:assert/strict";
import { posix } from "node:path";
import { test } from "node:test";
import { withApp } from "../support/app.js";
import { googleFiles, oneDriveFiles, savedPaths } from "../support/drives.js";
import { finishedState } from "../support/saved-state.js";

const state = finishedState();

const driveFiles = (app) => app.page.evaluate(() => standIn.googleDrive);

/** Saves to the folder that the window offers first. */
async function saveToGoogle(app) {
  await app.$("#save-google").click();
  await app.$("#folder-save:enabled").click();
  return app.waitForMessage("#google-status", /Saved \d+ files|stopped|not/);
}

test("the rules for AI apps can be read before saving and are named after it", () =>
  withApp(
    async (app) => {
      await app.button("AGENTS.md").click();
      await app.sees("#file-body", "Rules for AI apps");
      await app.sees("#file-about", "Standing rules");
      const message = await saveToGoogle(app);
      assert.match(message, /AGENTS\.md/);
    },
    { state },
  ));

test("everything lands where Atlas looks for it", () =>
  withApp(
    async (app) => {
      await saveToGoogle(app);
      const day = new Date().toLocaleDateString("sv");
      const skill = ".agents/skills/hill-bakery-design";
      assert.deepEqual(
        savedPaths(await driveFiles(app)),
        [
          ".atlasignore",
          "AGENTS.md",
          `sources/design/${day}-hill-bakery.md`,
          `outputs/design/${day}-hill-bakery/website.html`,
          ...[
            "SKILL.md",
            "taste.md",
            "brand.md",
            "theme/theme.css",
            "theme/kit.html",
            "examples/website.html",
            "formats/app-screen.md",
            "formats/deck.md",
            "formats/document.md",
            "formats/email.md",
            "formats/one-pager.md",
            "formats/social-post.md",
            "formats/website.md",
            "method/check.md",
            "method/layout.md",
            "method/reader.md",
          ].map((path) => `${skill}/${path}`),
        ]
          .map((path) => `My Atlas/${path}`)
          .sort(),
      );
    },
    { state },
  ));

test("every link between the files of the skill leads somewhere", () =>
  withApp(
    async (app) => {
      await saveToGoogle(app);
      const files = await driveFiles(app);
      const paths = savedPaths(files);
      let links = 0;
      for (const file of files) {
        if (!file.title.endsWith(".md") || !file.content) continue;
        const [path] = savedPaths(
          files.map((other) =>
            other === file ? other : { ...other, content: "" },
          ),
        );
        const text = Buffer.from(file.content, "base64").toString();
        for (const [, target] of text.matchAll(/\]\(([^)#:]+)\)/g)) {
          assert.ok(paths.includes(posix.join(path, "..", target)), target);
          links++;
        }
      }
      assert.ok(links > 15);
    },
    { state },
  ));

/** A folder My Atlas as the first version of the app made it. */
const OLD_FOLDER = [
  "My Atlas/sources/saved-skills/library-rules.md",
  "My Atlas/sources/saved-skills/hill-bakery-design/SKILL.md",
  ...Array.from({ length: 12 }, (_, i) => `My Atlas/note-${i}.md`),
];

const fillGoogle = (app, ...drive) =>
  app.setStandIn(
    (standIn, files) => {
      standIn.googleDrive = files;
    },
    googleFiles(...drive),
  );

test("an older folder keeps all its files and gets the rules it lacks", () =>
  withApp(
    async (app) => {
      const paths = [...OLD_FOLDER, "My Atlas/.atlasignore"];
      await fillGoogle(app, paths);
      await saveToGoogle(app);
      const files = await driveFiles(app);
      const old = googleFiles(paths);
      assert.deepEqual(files.slice(0, old.length), old);
      const names = files.map(({ title }) => title);
      assert.equal(names.filter((name) => name === "AGENTS.md").length, 1);
      assert.equal(names.filter((name) => name === ".atlasignore").length, 1);
    },
    { state },
  ));

test("the user's own rules never get a second file beside them", () =>
  withApp(
    async (app) => {
      await fillGoogle(app, [...OLD_FOLDER, "My Atlas/AGENTS.md"]);
      const message = await saveToGoogle(app);
      assert.doesNotMatch(message, /AGENTS\.md/);
      const files = await driveFiles(app);
      const rules = files.filter(({ title }) => title === "AGENTS.md");
      assert.deepEqual(
        rules.map(({ content }) => content),
        ["b2xk"],
      );
    },
    { state },
  ));

test("where Google Drive does not say what is in a folder, no rules are written", () =>
  withApp(
    async (app) => {
      await fillGoogle(app, OLD_FOLDER);
      await app.setStandIn((standIn) => {
        standIn.silentAbout = "id:My Atlas";
      });
      await saveToGoogle(app);
      const files = await driveFiles(app);
      assert.ok(!files.some(({ title }) => title === "AGENTS.md"));
      assert.ok(files.some(({ title }) => title === "taste.md"));
    },
    { state },
  ));

test("a folder of others inside the user's own is never written to", () =>
  withApp(
    async (app) => {
      await fillGoogle(app, ["My Atlas/", "sources/"], {
        others: ["My Atlas/sources"],
      });
      await saveToGoogle(app);
      const parents = (await driveFiles(app)).map(({ parentId }) => parentId);
      assert.ok(parents.includes("id:My Atlas"));
      assert.ok(!parents.includes("id:My Atlas/sources"));
      assert.ok(!parents.includes("id:sources"));
    },
    { state },
  ));

test("OneDrive: a second save keeps the first, and the user's own rules", () =>
  withApp(
    async (app) => {
      await app.setStandIn(
        (standIn, files) => {
          standIn.oneDrive = files;
        },
        oneDriveFiles(["Work/My Atlas/Agents.md"]),
      );
      const files = () => app.page.evaluate(() => standIn.oneDrive);
      await app.$("#save-onedrive").click();
      await app.$("#folder-list button").click();
      for (const times of [1, 2]) {
        await app.button("Add to My Atlas").click();
        const message = await app.waitForMessage("#onedrive-status", /Saved/);
        assert.match(message, /in OneDrive › Work › My Atlas:/);
        const paths = savedPaths(await files());
        const skills = paths.filter((path) => path.endsWith("/SKILL.md"));
        assert.equal(skills.length, times);
        assert.ok(skills[0].startsWith("Work/My Atlas/.agents/skills/"));
        assert.ok(!paths.some((path) => path.endsWith("/AGENTS.md")));
        await app.page.evaluate(
          () => (document.getElementById("onedrive-status").textContent = ""),
        );
        // It opens in the same folder again.
        await app.$("#save-onedrive:enabled").click();
      }
    },
    { state },
  ));

test("a save that stops says so and goes on in the same folder", () =>
  withApp(
    async (app) => {
      await app.$("#save-google").click();
      await app.$("#folder-save:enabled").click();
      await app.page.waitForFunction(() => standIn.googleDrive.length > 6);
      await app.setStandIn((standIn) => {
        standIn.connectorErrors["Google Drive"] = "server_unavailable";
      });
      await app.sees("#google-status", "files were saved before it stopped");
      await app.setStandIn((standIn) => {
        standIn.connectorErrors = {};
      });
      await app.$("#save-google").click();
      await app.sees("#folder-goes-to", "Goes to My Drive › My Atlas");
      await app.button("Add to My Atlas").click();
      await app.waitForMessage("#google-status", /^Saved/);
      const roots = (await driveFiles(app)).filter(
        ({ title }) => title === "My Atlas",
      );
      assert.equal(roots.length, 1);
    },
    { state },
  ));

test("on the page of somebody else the app says how to get an own copy", () =>
  withApp(
    async (app) => {
      await app.sees("#skill-visitor", "Press Duplicate");
      for (const id of [
        "save-onedrive",
        "save-google",
        "save-zip",
        "save-atlas",
      ])
        assert.ok(await app.$(`#${id}`).isDisabled(), id);
      await app.goTo("design");
      await app.sees("#design-visitor", "Press Duplicate");
      await app.goTo("theme");
      assert.ok(await app.$("#design-visitor").isHidden());
    },
    {
      state,
      prepare: (page) =>
        page.addInitScript(() => (window.standIn.isVisitor = true)),
    },
  ));

test("in an own copy there is no such line", () =>
  withApp(
    async (app) => {
      await app.$("#save-google:enabled").waitFor();
      assert.ok(await app.$("#skill-visitor").isHidden());
    },
    { state },
  ));
