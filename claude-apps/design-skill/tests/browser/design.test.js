import assert from "node:assert/strict";
import { test } from "node:test";
import { withApp } from "../support/app.js";
import { finishedState } from "../support/saved-state.js";

const UNSAFE = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=https://bad.example">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter"><style>h1{color:red}</style><script>alert(1)</script></head>
<body onload="alert(1)"><h1 onclick="alert(1)">Bread</h1><a id="bad" href=" java&#10;script:alert(1)">a</a><a id="good" href="https://hill.example/">b</a>
<img id="photo" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><svg><a href="#"><animate attributeName="href" to="javascript:alert(1)"/></a></svg>
<iframe srcdoc="<script>alert(1)</script>"></iframe><object data="https://bad.example/x"></object><noscript><p title="</noscript><script>alert(1)</script>"></noscript>
<form action="https://bad.example/send"><input><button formaction="https://bad.example/">Send</button></form></body></html>`;

const isClean = (html) => {
  assert.doesNotMatch(
    html,
    /<script|<iframe|<object|<noscript|<animate|refresh|bad\.example|\son\w+=|script:/i,
  );
  assert.match(html, /h1\{color:red\}/);
  assert.match(html, /fonts\.googleapis\.com/);
  assert.match(html, /https:\/\/hill\.example\//);
  assert.match(html, /data:image\/gif/);
};

test("a layout becomes a design, is checked, changed and changed back", () =>
  withApp(
    async (app) => {
      await app.button("Use this layout").click();
      await app.settled();
      const made = (await app.saved()).html.landing;
      assert.match(made, /On the shelf today/, "the repair of the check");
      const [check] = await app.asked("check");
      assert.ok(check.options.images > 0, "Claude looks at pictures of it");

      await app.$("#comment").fill("Shorter headline");
      await app.$("#comment").press("Enter");
      await app.sees("#work", "Made the headline shorter");
      assert.match((await app.saved()).html.landing, /Fresh bread today/);
      await app.button("Undo the last change").click();
      assert.equal((await app.saved()).html.landing, made);
    },
    { state: finishedState({ view: "layout", html: {}, skill: "" }) },
  ));

test("nothing in a design can act by itself, also after a change", () =>
  withApp(
    async (app) => {
      await app.setStandIn((standIn, html) => {
        standIn.answers.design = html;
        standIn.answers.check = "{}";
        standIn.answers.change = JSON.stringify({
          see: "Added a map",
          find: "Bread</h1>",
          replace:
            'Bread</h1><iframe src="https://bad.example"></iframe><p onclick="x()">Map</p>',
        });
      }, UNSAFE);
      await app.button("Use this layout").click();
      await app.settled();
      isClean((await app.saved()).html.landing);

      await app.$("#comment").fill("Add a map");
      await app.$("#comment").press("Enter");
      await app.sees("#work", "Added a map");
      const { html } = await app.saved();
      isClean(html.landing);
      assert.match(html.landing, /<p>Map<\/p>/);
    },
    { state: finishedState({ view: "layout", html: {}, skill: "" }) },
  ));

test("a design saved by an older version is cleaned as well", () =>
  withApp(
    async (app) => {
      await app.$("#take .preview iframe").first().waitFor();
      const shown = await app
        .$("#take .preview iframe")
        .first()
        .getAttribute("srcdoc");
      isClean(shown.replace(/<meta http-equiv="Content-Security[^>]*>/i, ""));
    },
    { state: finishedState({ html: { landing: UNSAFE } }) },
  ));

test("the line for a comment comes back from the full-size view", () =>
  withApp(
    async (app) => {
      await app.$("#point").click();
      await app.$("#viewer-comment #comment-form").waitFor();
      await app.$("#viewer-close").click();
      await app.$("#comment-dock #comment-form").waitFor();
    },
    { state: finishedState({ view: "design" }) },
  ));
