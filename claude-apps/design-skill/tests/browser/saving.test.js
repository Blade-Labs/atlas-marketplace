import assert from "node:assert/strict";
import { posix } from "node:path";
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
      await app.button("AGENTS.md").click();
      await app.sees("#file-body", "Rules for AI apps");
      await app.sees("#file-about", "Standing rules");
      const message = await saveToGoogle(app);
      assert.match(message, /AGENTS\.md/);
    },
    { state },
  ));

/** The paths of all files in the drive that hold something. */
const savedPaths = (files) =>
  files
    .filter(({ content }) => content)
    .map((file) =>
      [file, ...foldersAbove(file, files)]
        .map(({ title }) => title)
        .reverse()
        .join("/"),
    )
    .sort();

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
        const [path] = savedPaths([file, ...foldersAbove(file, files)]);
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
const oldFolder = (type, ...more) => {
  const own = { owner: "user@example.com" };
  const folder = (id, title, parentId) => ({
    ...own,
    id,
    title,
    parentId,
    mimeType: type,
  });
  const file = (id, title, parentId) => ({
    ...own,
    id,
    title,
    parentId,
    content: "b2xk",
  });
  return [
    folder("mine", "My Atlas", "root"),
    folder("sources", "sources", "mine"),
    folder("saved", "saved-skills", "sources"),
    file("rules", "library-rules.md", "saved"),
    ...Array.from({ length: 12 }, (_, i) => file(`f${i}`, `${i}.md`, "mine")),
    ...more.map((title, i) => file(`own${i}`, title, "mine")),
  ];
};

test("an older folder keeps all its files and gets the rules it lacks", () =>
  withApp(
    async (app) => {
      const old = oldFolder(FOLDER, ".atlasignore");
      await app.setStandIn((standIn, files) => {
        standIn.googleDrive = files;
      }, old);
      await saveToGoogle(app);
      const files = await driveFiles(app);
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
      await app.setStandIn(
        (standIn, files) => {
          standIn.googleDrive = files;
        },
        oldFolder(FOLDER, "AGENTS.md"),
      );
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
      await app.setStandIn((standIn, files) => {
        standIn.googleDrive = files;
        standIn.silentAbout = "mine";
      }, oldFolder(FOLDER));
      await saveToGoogle(app);
      const files = await driveFiles(app);
      assert.ok(!files.some(({ title }) => title === "AGENTS.md"));
      assert.ok(files.some(({ title }) => title === "SKILL.md"));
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
