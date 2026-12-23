// Opens the app in a private headless Chrome, served as plain files, with a stand-in for Claude.
import { readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { after } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const APP = fileURLToPath(new URL("../../", import.meta.url));
const STAND_IN = fileURLToPath(new URL("stand-in.js", import.meta.url));
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};

const missingFiles = [];
const server = http.createServer(async (request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const file = path.join(APP, pathname === "/" ? "index.html" : pathname);
  try {
    const content = await readFile(file);
    response.setHeader(
      "content-type",
      TYPES[path.extname(file)] || "text/plain",
    );
    response.end(content);
  } catch {
    if (pathname !== "/favicon.ico") missingFiles.push(pathname);
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
});
after(async () => {
  await browser.close();
  server.close();
});

/**
 * Opens the app, runs a test with it and checks that nothing went wrong unseen.
 * @param {(app: App) => Promise<void>} run
 * @param {object} [options]
 * @param {object} [options.state]     What an earlier visit has saved.
 * @param {object} [options.viewport]
 * @param {(page: import('playwright-core').Page) => Promise<void>} [options.prepare]
 */
export async function withApp(run, { state, viewport, prepare } = {}) {
  const context = await browser.newContext({
    viewport: viewport || { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  try {
    // Only the two libraries come from outside. Fonts would only slow the tests down.
    await context.route(
      (url) => url.protocol.startsWith("http") && !url.href.startsWith(address),
      (route) =>
        route.request().url().startsWith("https://cdnjs.cloudflare.com/")
          ? route.continue()
          : route.abort(),
    );
    await context.addInitScript({ path: STAND_IN });
    if (state) {
      await context.addInitScript((saved) => {
        if (window === top && !localStorage.getItem("design-skill-2"))
          localStorage.setItem("design-skill-2", JSON.stringify(saved));
      }, state);
    }
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      // Fonts are left out here, and scripts in a design are blocked by the app on purpose.
      const isExpected = /ERR_FAILED|Content Security Policy/.test(
        message.text(),
      );
      if (message.type() === "error" && !isExpected)
        errors.push(message.text());
    });
    await prepare?.(page);
    await page.goto(address);
    await run(new App(page));
    const problems = [...errors, ...missingFiles.splice(0)];
    if (problems.length && !prepare) throw new Error(problems.join("\n"));
  } finally {
    await context.close();
  }
}

/** What the tests do with the page, in the words of the app. */
class App {
  constructor(page) {
    this.page = page;
  }

  $(selector) {
    return this.page.locator(selector);
  }

  /** The first visible button with these words. */
  button(name) {
    return this.page.getByRole("button", { name }).first();
  }

  async goTo(step) {
    await this.$(`#steps button[data-step=${step}]`).click();
  }

  /** Waits until the app has nothing left to do. */
  async settled() {
    await this.page.waitForFunction(() => {
      const steps = document.querySelectorAll("#steps li");
      return steps.length && !document.querySelector("#steps li.busy");
    });
  }

  async sees(selector, text) {
    await this.$(selector).filter({ hasText: text }).first().waitFor();
  }

  /** The state as it is saved in the browser. */
  saved() {
    return this.page.evaluate(() =>
      JSON.parse(localStorage.getItem("design-skill-2")),
    );
  }

  /** The questions Claude got, all of them or of one kind. */
  asked(kind) {
    return this.page.evaluate(
      (wanted) =>
        standIn.asked.filter((question) => !wanted || question.kind === wanted),
      kind,
    );
  }

  /** Changes the stand-in: setStandIn((standIn, value) => …, value). */
  setStandIn(change, value) {
    return this.page.evaluate(`(${change})(standIn, ${JSON.stringify(value)})`);
  }

  async waitForMessage(selector, pattern) {
    await this.$(selector).filter({ hasText: pattern }).waitFor();
    return this.$(selector).innerText();
  }
}
