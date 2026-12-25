import { createServer } from "node:http";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = readFileSync(join(root, "tests/fixtures/article.html"));
const screenshotDir = process.env.SCREENSHOT_DIR || join(root, "test-results");
const sampleText =
  "Roham Tools saves highlighted text on a page so you can find it later. The floating menu can summarize a long passage by keeping the most useful sentences. Explain restates each sentence in plainer words. Copy Markdown includes the page title and URL. Search and delete happen in the popup after you save a snippet.";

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
  permissions: ["clipboard-read", "clipboard-write"],
  args: [
    `--disable-extensions-except=${root}`,
    `--load-extension=${root}`,
    "--no-first-run",
  ],
});

const result = {
  loaded: false,
  menuOpened: false,
  summarized: false,
  explained: false,
  copiedMarkdown: false,
  saved: false,
  popupListed: false,
  searched: false,
  deleted: false,
  extensionId: null,
  notes: [],
};

async function openMenu(page) {
  await page.locator("#sample").selectText();
  await page.keyboard.down("Alt");
  await page.keyboard.press("KeyR");
  await page.keyboard.up("Alt");
  const menu = page.locator("#roham-tools-menu");
  await menu.waitFor({ state: "visible", timeout: 5000 });
  return menu;
}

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
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: pageUrl });
  await page.goto(pageUrl, { waitUntil: "domcontentloaded" });
  await page.locator("#sample").waitFor({ timeout: 10000 });
  result.notes.push("Fixture URL: " + page.url());

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.evaluate(() => chrome.storage.local.set({ snippets: [] }));
  await popup.reload();
  await popup.locator("#empty").waitFor({ state: "visible", timeout: 5000 });
  result.notes.push("Cleared stored snippets before save");
  await page.bringToFront();

  let menu = await openMenu(page);
  result.menuOpened = true;
  const labels = await menu.locator("button").allTextContents();
  result.notes.push("Menu buttons: " + labels.join(", "));
  await page.screenshot({ path: join(screenshotDir, "menu.png") });

  await menu.locator('[data-action="summarize"]').click();
  const summary = await menu.locator('.roham-tools-result[data-kind="summary"]').textContent();
  result.summarized =
    summary.length < sampleText.length &&
    summary.includes("Roham Tools saves highlighted text") &&
    summary.includes("Search and delete happen in the popup") &&
    summary !== sampleText;
  result.notes.push("Summary: " + summary);
  await page.screenshot({ path: join(screenshotDir, "summarize.png") });

  await menu.locator('[data-action="explain"]').click();
  const explanation = await menu.locator('.roham-tools-result[data-kind="explain"]').textContent();
  result.explained =
    explanation.includes("In plain language") &&
    explanation.includes("selected text") &&
    explanation.includes("small window") &&
    /formatted text/i.test(explanation) &&
    explanation.includes("address") &&
    explanation.includes("saved note") &&
    explanation.includes("Extra detail:");
  result.notes.push("Explain: " + explanation);
  await page.screenshot({ path: join(screenshotDir, "explain.png") });

  await menu.locator('[data-action="copy-markdown"]').click();
  await menu.locator('.roham-tools-result[data-kind="status"]').waitFor({ timeout: 5000 });
  const copiedStatus = await menu.locator(".roham-tools-result").textContent();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  result.copiedMarkdown =
    copiedStatus === "Copied Markdown" &&
    clipboard.includes(sampleText) &&
    clipboard.includes("Roham Tools fixture") &&
    clipboard.includes(pageUrl);
  result.notes.push("Clipboard: " + JSON.stringify(clipboard));
  await page.screenshot({ path: join(screenshotDir, "copy-markdown.png") });

  await menu.locator('[data-action="save"]').click();
  await page.locator('#roham-tools-menu .roham-tools-result[data-kind="status"]').waitFor({ timeout: 5000 });
  const savedStatus = await page.locator('#roham-tools-menu .roham-tools-result[data-kind="status"]').textContent();
  result.saved = savedStatus === "Saved";
  result.notes.push("Save status: " + savedStatus);
  await page.screenshot({ path: join(screenshotDir, "saved.png") });

  await popup.bringToFront();
  await popup.reload();
  await popup.locator("#snippet-list li").first().waitFor({ timeout: 5000 });
  const listedCount = await popup.locator("#snippet-list li").count();
  const listed = await popup.locator(".snippet-text").first().textContent();
  result.popupListed = listedCount === 1 && listed.includes("Roham Tools saves highlighted text on a page so you can find it later.");
  result.notes.push("Popup text: " + listed);
  await popup.screenshot({ path: join(screenshotDir, "popup.png") });

  await popup.locator("#search").fill("no-such-snippet");
  await popup.locator("#empty").waitFor({ state: "visible", timeout: 5000 });
  const emptySearch = await popup.locator("#empty").textContent();
  await popup.screenshot({ path: join(screenshotDir, "search-miss.png") });

  await popup.locator("#search").fill("useful sentences");
  await popup.locator("#snippet-list li").first().waitFor({ timeout: 5000 });
  const searchHit = await popup.locator(".snippet-text").first().textContent();
  result.searched = emptySearch === "No matching snippets." && searchHit.includes("useful sentences");
  result.notes.push("Search miss: " + emptySearch + "; hit: " + searchHit);
  await popup.screenshot({ path: join(screenshotDir, "search-hit.png") });

  await popup.locator(".delete-snippet").click();
  await popup.locator("#empty").waitFor({ state: "visible", timeout: 5000 });
  await popup.locator("#search").fill("");
  const afterDelete = await popup.locator("#snippet-list li").count();
  const emptyAfterDelete = await popup.locator("#empty").textContent();
  result.deleted = afterDelete === 0 && emptyAfterDelete === "No snippets yet.";
  result.notes.push("After delete: " + emptyAfterDelete);
  await popup.screenshot({ path: join(screenshotDir, "deleted.png") });
} catch (error) {
  result.notes.push(String(error && error.stack ? error.stack : error));
} finally {
  writeFileSync(join(screenshotDir, "browser-check.json"), JSON.stringify(result, null, 2));
  await context.close();
  server.close();
}

console.log(JSON.stringify(result, null, 2));
if (
  !result.loaded ||
  !result.menuOpened ||
  !result.summarized ||
  !result.explained ||
  !result.copiedMarkdown ||
  !result.saved ||
  !result.popupListed ||
  !result.searched ||
  !result.deleted
) {
  process.exit(1);
}
