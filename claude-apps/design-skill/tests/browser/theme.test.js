import assert from "node:assert/strict";
import { test } from "node:test";
import { withApp } from "../support/app.js";

test("from a few words to a theme that the user mixed", () =>
  withApp(async (app) => {
    await app.$("#brief").fill("We are a small bakery in Leeds.");
    // The pair picker hides the reading as soon as twelve themes arrive.
    await app.setStandIn((s) => s.held.add("themes"));
    await app.button("Find my theme").click();
    await app.sees("#heard", "small bakery");
    await app.setStandIn((s) => s.release("themes"));

    await app.$("#pair-answers button").first().waitFor();
    await app.$("#choices .preview").first().click();
    await app.page.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem("design-skill-2")).hist.length === 1,
    );
    await app.button("Skip to the themes").click();
    await app.settled();
    await app.$("#choices.theme .choice").nth(5).waitFor();
    await app.$("#choices .preview").nth(1).click();
    await app.sees("#taste", "Warm and calm");

    await app.button("Round corners").click();
    const { theme, pick } = await app.saved();
    assert.equal(theme.id, pick);
    assert.equal(theme.radius, 22);
  }));

test("a wish brings other themes", () =>
  withApp(async (app) => {
    await app.$("#brief").fill("We are a small bakery in Leeds.");
    await app.button("Find my theme").click();
    await app.button("Skip to the themes").click();
    await app.settled();
    await app.$("#comment").fill("calmer and dark");
    await app.$("#comment").press("Enter");
    await app.page.waitForFunction(
      () => standIn.asked.filter(({ kind }) => kind === "themes").length === 2,
    );
    await app.settled();
    assert.match((await app.asked("themes"))[1].prompt, /calmer and dark/);
  }));

test("a question that fails can be asked again", () =>
  withApp(async (app) => {
    await app.setStandIn((standIn) => {
      standIn.failNext.themes = "rate_limited";
    });
    await app.$("#brief").fill("We are a small bakery in Leeds.");
    await app.button("Find my theme").click();
    await app.sees("#start-message, #work-message", /\S/);
    await app.goTo("start");
    await app.button("Find my theme").click();
    await app.button("Skip to the themes").click();
    await app.$("#choices.theme .choice").nth(5).waitFor();
  }));
