import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { posix } from "node:path";
import { test } from "node:test";
import { claude } from "../../src/claude/connection.js";
import { loadGuides } from "../../src/export/guides.js";
import { atlasSkill } from "../../src/export/skill-files.js";
import { replaceState, state } from "../../src/state.js";
import { ADDRESS, checkAtlas, saveAtlas } from "../../src/storage/atlas.js";
import { finishedState } from "../support/saved-state.js";

test("every file can be reached from SKILL.md, including links inside the real guides", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async (file) =>
      new Response(await readFile(new URL("../../" + file, import.meta.url))),
  );
  await loadGuides();
  replaceState(finishedState());
  state.skill =
    state.skill.replace(
      "=== brand.md",
      "Add a line here after every piece: the date, what they chose or changed, and why.\n=== brand.md",
    ) + "\u200b";
  const { name, files } = atlasSkill();
  assert.equal(name, "hill-bakery-design");
  assert.doesNotMatch(
    JSON.stringify(files),
    /\u200b|theme\/|examples\/|Add a line here|add one line to the log/,
  );
  const reached = new Set(["SKILL.md"]);
  for (const path of reached) {
    assert.ok(path.endsWith(".md") && files[path], path);
    for (const [, target] of files[path].matchAll(/\]\(([^)]+)\)/g)) {
      reached.add(posix.join(path, "..", target));
    }
  }
  assert.equal(reached.size, 13);
  assert.deepEqual(reached, new Set(Object.keys(files)));
  state.stale = true;
  assert.equal(atlasSkill(), null);
});

const server = {
  server: "Atlas Cloud",
  authStatus: "connected",
  tools: ["atlas_search", "atlas_fetch", "atlas_save_skill"].map((name) => ({
    name,
  })),
};
const schema = {
  type: "object",
  properties: {
    name: { type: "string" },
    files: { type: "object", additionalProperties: { type: "string" } },
  },
  required: ["files", "name"],
};

test("a single connected label must have the right address when given, tools and save contract", async () => {
  const check = (servers, inputSchema = schema) => {
    claude.connectors = {
      listTools: async () => ({ servers }),
      describeTool: async () => ({ inputSchema }),
    };
    return checkAtlas();
  };
  const present = await check([server]);
  assert.ok(present.target);
  assert.equal(present.install, undefined);
  assert.ok((await check([])).install);
  assert.ok((await check([{ ...server, url: ADDRESS }])).target);
  for (const choices of [
    undefined,
    [server, server],
    [{ server: "atlas cloud" }],
    [{ server: "Renamed", url: ADDRESS }],
    [{ ...server, server: "Atlas Cloud backup" }],
    [{ ...server, authStatus: "unknown" }],
    [{ ...server, url: ADDRESS + "?other" }],
    [{ ...server, serverUrl: ADDRESS, uri: ADDRESS + "/other" }],
    [{ ...server, tools: server.tools.slice(1) }],
    [{ ...server, tools: server.tools.slice(0, -1) }],
  ]) {
    const result = await check(choices);
    assert.ok(result.issue);
    assert.equal(result.install, undefined);
  }
  for (const wrong of [
    null,
    {},
    { ...schema, required: ["name"] },
    {
      ...schema,
      properties: { ...schema.properties, files: { type: "array" } },
    },
  ])
    assert.ok((await check([server], wrong)).issue);
});

const bundle = { name: "test", files: { "SKILL.md": "# Test" } };
const receipt = { path: "sources/saved-skills/test/SKILL.md", files: 1 };

test("the receipt must confirm the exact path and file count", async () => {
  const attempt = (reply) =>
    saveAtlas(
      {
        callTool: async (...args) => {
          assert.deepEqual(args, [
            "Atlas Cloud",
            "atlas_save_skill",
            bundle,
            { cache: false },
          ]);
          return reply;
        },
      },
      bundle,
    );
  assert.equal(await attempt({ structuredContent: receipt }), null);
  assert.equal(
    await attempt({
      content: [{ type: "text", text: JSON.stringify(receipt) }],
    }),
    null,
  );
  for (const malformed of [
    null,
    {},
    { isError: true, structuredContent: receipt },
    { structuredContent: { ...receipt, error: "refused" } },
    { structuredContent: { ...receipt, files: 2 } },
    { structuredContent: { ...receipt, path: "wrong" } },
  ])
    assert.match(await attempt(malformed), /unconfirmed/);
  for (const [code, message] of [
    ["atlas-quota", /full/],
    ["atlas-library-changed", /changed/],
    ["atlas-skill-invalid", /invalid/],
    ["atlas-skill-exists", /exists/],
    ["constructor", /unconfirmed/],
  ]) {
    const issue = await attempt({
      isError: true,
      content: [
        { type: "text", text: code },
        { type: "text", text: "private detail" },
      ],
    });
    assert.match(issue, message);
    assert.doesNotMatch(issue, /private detail/);
  }
});

test("a timed out save is uncertain and is never automatically repeated", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let calls = 0;
  const pending = saveAtlas(
    {
      callTool: () => {
        calls++;
        return new Promise(() => {});
      },
    },
    bundle,
  );
  t.mock.timers.tick(60001);
  assert.match(await pending, /Check your Library/);
  t.mock.timers.tick(60001);
  assert.equal(calls, 1);
});
