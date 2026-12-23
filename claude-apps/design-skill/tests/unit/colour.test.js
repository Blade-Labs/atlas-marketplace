import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast, isDark, mix, readable } from "../../src/theme/colour.js";
import { FONT_FAMILIES } from "../../src/theme/fonts.js";
import { LIBRARY } from "../../src/theme/library.js";
import { completeTheme, withBrandColour } from "../../src/theme/theme.js";

test("contrast follows the WCAG measure", () => {
  assert.equal(contrast("#000000", "#ffffff"), 21);
  assert.equal(contrast("#777777", "#777777"), 1);
});

test("mixing goes from the first colour to the second", () => {
  assert.equal(mix("#000000", "#ffffff", 0).toLowerCase(), "#000000");
  assert.equal(mix("#000000", "#ffffff", 1).toLowerCase(), "#ffffff");
  assert.ok(isDark("#101010") && !isDark("#f0f0f0"));
});

test("a colour is changed until it can be read on its ground", () => {
  assert.ok(contrast(readable("#ffee88", ["#ffffff"], 4.5), "#ffffff") >= 4.5);
});

test("every theme in the library can be read, in fonts the app ships", () => {
  for (const theme of LIBRARY.map(completeTheme)) {
    assert.ok(contrast(theme.ink, theme.ground) >= 4.5, `${theme.id}: text`);
    assert.ok(
      contrast(theme.accentText, theme.ground) >= 4,
      `${theme.id}: accent as text`,
    );
    assert.ok(FONT_FAMILIES.includes(theme.display), theme.display);
    assert.ok(FONT_FAMILIES.includes(theme.text), theme.text);
  }
});

test("a pale brand colour still gives buttons that can be read", () => {
  const theme = withBrandColour(completeTheme(LIBRARY[0]), "#ffe14d");
  assert.ok(contrast(theme.accent, theme.onAccent) >= 4);
});
