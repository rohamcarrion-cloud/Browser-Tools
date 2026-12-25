const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

function loadSnippetsApi() {
  const source = fs.readFileSync(path.join(__dirname, "..", "lib", "snippets.js"), "utf8");
  vm.runInThisContext(source);
  return globalThis.RohamSnippets;
}

function createMemoryStorage(initial) {
  const data = { ...(initial || {}) };
  return {
    async get(key) {
      return { [key]: data[key] };
    },
    async set(values) {
      Object.assign(data, values);
    },
    snapshot() {
      return { ...data };
    },
  };
}

const snippetsApi = loadSnippetsApi();

test("createSnippet trims text and stores page details", () => {
  const snippet = snippetsApi.createSnippet({
    text: "  hello world  ",
    url: "https://example.com",
    title: "Example",
    now: 1000,
    id: "snip-1",
  });

  assert.equal(snippet.text, "hello world");
  assert.equal(snippet.url, "https://example.com");
  assert.equal(snippet.title, "Example");
  assert.equal(snippet.savedAt, 1000);
  assert.equal(snippet.id, "snip-1");
});

test("createSnippet rejects empty text", () => {
  assert.throws(() => snippetsApi.createSnippet({ text: "   " }), /empty/);
});

test("saveSnippet writes newest snippet first into storage", async () => {
  const storage = createMemoryStorage();
  const first = snippetsApi.createSnippet({ text: "one", now: 1, id: "a" });
  const second = snippetsApi.createSnippet({ text: "two", now: 2, id: "b" });

  await snippetsApi.saveSnippet(storage, first);
  const saved = await snippetsApi.saveSnippet(storage, second);
  const loaded = await snippetsApi.loadSnippets(storage);

  assert.deepEqual(saved.map((item) => item.id), ["b", "a"]);
  assert.deepEqual(loaded.map((item) => item.text), ["two", "one"]);
  assert.equal(storage.snapshot().snippets.length, 2);
});

test("loadSnippets returns an empty list when storage is blank", async () => {
  const storage = createMemoryStorage();
  const loaded = await snippetsApi.loadSnippets(storage);
  assert.deepEqual(loaded, []);
});
