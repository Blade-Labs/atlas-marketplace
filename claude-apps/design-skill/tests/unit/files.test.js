// The shape of the app itself: what may import what, and whether its files are complete.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const APP = fileURLToPath(new URL("../../", import.meta.url));
const read = (file) => readFileSync(path.join(APP, file), "utf8");
const filesIn = (folder) =>
  readdirSync(path.join(APP, folder), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(APP, path.join(entry.parentPath, entry.name)),
    );

const importsOf = new Map(
  filesIn("src").map((file) => [
    file,
    [...read(file).matchAll(/^(?:import|\} from) [^;]*?"(\.[^"]+)";/gm)].map(
      ([, target]) => path.join(path.dirname(file), target),
    ),
  ]),
);

test("modules never import each other in a circle", () => {
  const finished = new Set();
  const visit = (file, trail) => {
    assert.ok(!trail.includes(file), [...trail, file].join(" > "));
    if (finished.has(file)) return;
    for (const next of importsOf.get(file)) visit(next, [...trail, file]);
    finished.add(file);
  };
  for (const file of importsOf.keys()) visit(file, []);
});

test("only the steps and main.js know about the steps", () => {
  for (const [file, targets] of importsOf) {
    if (/^src\/(steps\/|main\.js)/.test(file)) continue;
    const step = targets.find((target) => target.startsWith("src/steps/"));
    assert.equal(step, undefined, `${file} imports ${step}`);
  }
});

test("every guide in skill/ and folder/ is part of what the user gets", () => {
  const list = read("src/export/guides.js");
  for (const file of [...filesIn("skill"), ...filesIn("folder")])
    assert.ok(list.includes(file.replace(/^skill\//, "")), file);
});

test("every font lies there with its licence", () => {
  const fonts = JSON.parse(read("fonts/index.json"));
  for (const { family, file } of fonts) {
    assert.ok(existsSync(path.join(APP, "fonts", file)), file);
    const licence = `fonts/licences/${family.replaceAll(" ", "_")}.txt`;
    assert.ok(existsSync(path.join(APP, licence)), licence);
  }
  const files = filesIn("fonts").filter((file) => file.endsWith(".woff2"));
  assert.equal(files.length, new Set(fonts.map(({ file }) => file)).size);
});

test("app.json points at pictures that exist", () => {
  const app = JSON.parse(read("app.json"));
  for (const picture of app.pictures)
    assert.ok(existsSync(path.join(APP, picture)), picture);
  for (const { name, why } of app.permissions) assert.ok(name && why);
});
