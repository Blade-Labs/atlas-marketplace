import assert from "node:assert/strict";
import { test } from "node:test";
import { withApp } from "../support/app.js";
import { finishedState } from "../support/saved-state.js";

const state = finishedState();
const calls = (app) => app.page.evaluate(() => standIn.connectorCalls);
const connect = (app) =>
  app.setStandIn((s) => {
    s.connectors = ["Atlas Cloud"];
  });
async function approve(app) {
  await app.$("#atlas-verify").check();
  await app.$("#atlas-confirm").click();
}

test("setup keeps the skill in Design until the user confirms the reviewed files", () =>
  withApp(
    async (app) => {
      await app.$("#save-atlas").click();
      await app.sees("#atlas-note", "Add Atlas Cloud");
      const add = app.page.getByRole("link", {
        name: "Add Atlas Cloud in Claude",
      });
      assert.equal(
        await add.getAttribute("href"),
        "https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Atlas%20Cloud&connectorUrl=https%3A%2F%2Fconsole.bladelabs.io%2Fmcp%2Fatlas-cloud",
      );
      assert.equal(await add.getAttribute("target"), "_blank");
      assert.equal(await add.getAttribute("rel"), "noopener noreferrer");
      assert.ok(
        await app
          .$("#atlas-dialog")
          .evaluate((element) => element.scrollWidth <= element.clientWidth),
      );
      assert.ok(await app.$("#atlas-confirm").isHidden());
      const setup = app.$("#atlas-setup");
      assert.equal(
        await setup.getAttribute("href"),
        "https://console.bladelabs.io/atlas/cloud?from=design",
      );
      assert.equal(await setup.getAttribute("target"), "_blank");
      assert.equal(await setup.getAttribute("rel"), "noopener noreferrer");
      await app.$("#atlas-zip").click();
      await app.sees("#atlas-zip-status", "Downloaded");
      const zip = await app.page.evaluate(async () => {
        const archive = await JSZip.loadAsync(standIn.downloads[0].blob);
        const files = Object.values(archive.files).filter((file) => !file.dir);
        return Object.fromEntries(
          await Promise.all(
            files.map(async (file) => [file.name, await file.async("string")]),
          ),
        );
      });
      await connect(app);
      await app.$("#atlas-retry").click();
      await app.$("#atlas-verify").waitFor();
      assert.equal(await add.count(), 0);
      assert.ok(await app.$("#atlas-confirm").isDisabled());
      assert.equal(
        await app.$("#atlas-address").textContent(),
        "https://console.bladelabs.io/mcp/atlas-cloud",
      );
      await app.sees(
        "#atlas-path",
        "sources/saved-skills/hill-bakery-design/SKILL.md",
      );
      const files = {};
      for (const path of await app.$("#atlas-file option").allTextContents()) {
        await app.$("#atlas-file").selectOption(path);
        files[path] = await app.$("#atlas-text").textContent();
        assert.equal(files[path], zip["hill-bakery-design/" + path]);
      }
      assert.equal(Object.keys(files).length, 13);
      assert.equal(Object.keys(zip).length, 13);
      assert.deepEqual(await calls(app), []);
      await approve(app);
      await app.sees("#atlas-status", "Saved. In a new Claude chat");
      assert.deepEqual(await calls(app), [
        {
          server: "Atlas Cloud",
          tool: "atlas_save_skill",
          input: { name: "hill-bakery-design", files },
        },
      ]);

      await app.$("#save-atlas").click();
      await approve(app);
      await app.sees("#atlas-note", "already exists");
      assert.ok(await app.$("#atlas-confirm").isHidden());
    },
    { state, viewport: { width: 390, height: 844 } },
  ));

test("rewriting a saved skill clears its old receipt", () =>
  withApp(
    async (app) => {
      await connect(app);
      await app.$("#save-atlas").click();
      await approve(app);
      await app.sees("#atlas-status", "Saved.");
      await app.$("#trial-start").click();
      await app.$("#trial-wrong").fill("The headings are too heavy");
      await app.$("#trial-repair").click();
      await app.settled();
      await app.sees("#atlas-status", "Review the Markdown");
      assert.equal((await calls(app)).length, 1);
    },
    { state },
  ));

test("a late save result stays with its original version", () =>
  withApp(
    async (app) => {
      await connect(app);
      await app.setStandIn((s) => s.held.add("Atlas Cloud"));
      await app.$("#save-atlas").click();
      await approve(app);
      await app.sees("#atlas-note", "Saving");
      await app.$("#atlas-close").click();
      await app.page.evaluate(async () => {
        const { state } = await import("/src/state.js");
        state.skill += "Changed";
        standIn.release("Atlas Cloud");
      });
      await app.$("#save-atlas:enabled").waitFor();
      await app.sees("#atlas-status", "Review the Markdown");
      assert.equal((await calls(app)).length, 1);
    },
    { state },
  ));

test("a changed account, a changed skill and closing during the last check all stop the save", () =>
  withApp(
    async (app) => {
      await connect(app);
      await app.$("#save-atlas").click();
      await app.$("#atlas-verify").waitFor();
      await app.setStandIn((s) => {
        s.atlas.accountId = "library-b";
      });
      await approve(app);
      await app.sees("#atlas-note", "changed");
      await app.$("#atlas-retry").click();
      await app.$("#atlas-verify").waitFor();
      await app.page.evaluate(async () => {
        const { state } = await import("/src/state.js");
        state.skill += "Changed";
      });
      await approve(app);
      await app.sees("#atlas-note", "changed");
      await app.$("#atlas-retry").click();
      await app.$("#atlas-verify").waitFor();
      await app.setStandIn((s) => s.held.add("checkAtlas"));
      await approve(app);
      await app.sees("#atlas-note", "again");
      await app.$("#atlas-close").click();
      await app.setStandIn((s) => s.release("checkAtlas"));
      await app.$("#save-atlas:enabled").waitFor();
      assert.deepEqual(await calls(app), []);
    },
    { state },
  ));

test("a narrow review treats the user's files as text and reports refused writes", () =>
  withApp(
    async (app) => {
      await connect(app);
      await app.$("#save-atlas").click();
      await app.$("#atlas-file").selectOption("brand.md");
      await app.sees("#atlas-text", "<img");
      assert.equal(await app.$("#atlas-text img").count(), 0);
      assert.ok(
        await app
          .$("#atlas-dialog")
          .evaluate((element) => element.scrollWidth <= element.clientWidth),
      );
      await app.setStandIn((s) => {
        s.connectorErrors["Atlas Cloud"] = "atlas-quota";
      });
      await approve(app);
      await app.sees("#atlas-note", "full");
      await app.$("#atlas-retry").click();
      await app.$("#atlas-verify").waitFor();
      assert.ok(await app.$("#atlas-confirm").isDisabled());
      await app.page.keyboard.press("Escape");
      assert.equal((await calls(app)).length, 1);
    },
    {
      state: finishedState({ skill: state.skill + "\n<img src='bad'>" }),
      viewport: { width: 390, height: 844 },
    },
  ));

test("too much Markdown is never sent or offered as an Atlas import", () =>
  withApp(
    async (app) => {
      await connect(app);
      await app.$("#save-atlas").click();
      await app.sees("#atlas-note", "48 KiB");
      assert.ok(await app.$("#atlas-confirm").isHidden());
      assert.ok(await app.$("#atlas-zip").isDisabled());
      assert.deepEqual(await calls(app), []);
    },
    { state: finishedState({ skill: state.skill + "é".repeat(25000) }) },
  ));
