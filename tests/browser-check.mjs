import { createServer } from "node:http";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = readFileSync(join(root, "tests/fixtures/article.html"));
const screenshotDir = process.env.SCREENSHOT_DIR || join(root, "test-results");

const server = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(fixture);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const pageUrl = `http://127.0.0.1:${port}/`;

mkdirSync(screenshotDir, { recursive: true });
const userDataDir = process.env.CHROME_PROFILE_DIR || join("/tmp", "roham-tools-chrome-profile");

const context = await chromium.launchPersistentContext(userDataDir, {
  headless: false,
  args: [
    `--disable-extensions-except=${root}`,
    `--load-extension=${root}`,
    "--no-first-run",
  ],
});

const result = {
  loaded: false,
  menuOpened: false,
  saved: false,
  popupListed: false,
  extensionId: null,
  notes: [],
};

try {
  let worker = context.serviceWorkers()[0];
  if (!worker) {
    worker = await context.waitForEvent("serviceworker", { timeout: 15000 });
  }
  const extensionId = worker.url().split("/")[2];
  result.extensionId = extensionId;
  result.loaded = Boolean(extensionId);
  result.notes.push("Loaded unpacked extension " + extensionId);

  const page = await context.newPage();
  await page.goto(pageUrl, { waitUntil: "domcontentloaded" });
  await page.locator("#sample").waitFor({ timeout: 10000 });
  result.notes.push("Fixture URL: " + page.url());

  await page.locator("#sample").selectText();
  await page.keyboard.down("Alt");
  await page.keyboard.press("KeyR");
  await page.keyboard.up("Alt");

  const menu = page.locator("#roham-tools-menu");
  await menu.waitFor({ state: "visible", timeout: 5000 });
  result.menuOpened = true;
  await page.screenshot({ path: join(screenshotDir, "menu.png") });

  const labels = await menu.locator("button").allTextContents();
  result.notes.push("Menu buttons: " + labels.join(", "));

  await menu.locator('[data-action="save"]').click();
  await page.locator("#roham-tools-menu .roham-tools-status").waitFor({ timeout: 5000 });
  result.saved = true;
  await page.screenshot({ path: join(screenshotDir, "saved.png") });

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator("#snippet-list li").first().waitFor({ timeout: 5000 });
  const listed = await popup.locator(".snippet-text").first().textContent();
  result.popupListed = listed.includes("Roham Tools should save this highlighted sentence.");
  result.notes.push("Popup text: " + listed);
  await popup.screenshot({ path: join(screenshotDir, "popup.png") });
} catch (error) {
  result.notes.push(String(error && error.stack ? error.stack : error));
} finally {
  writeFileSync(join(screenshotDir, "browser-check.json"), JSON.stringify(result, null, 2));
  await context.close();
  server.close();
}

console.log(JSON.stringify(result, null, 2));
if (!result.loaded || !result.menuOpened || !result.saved || !result.popupListed) {
  process.exit(1);
}
