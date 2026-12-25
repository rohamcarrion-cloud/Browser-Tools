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

test("summarizeText keeps a short sentence and condenses a longer passage", () => {
  const passage =
    "Roham Tools saves highlighted text on a page so you can find it later. The floating menu can summarize a long passage by keeping the most useful sentences. Explain restates each sentence in plainer words. Copy Markdown includes the page title and URL. Search and delete happen in the popup after you save a snippet.";
  const summary = snippetsApi.summarizeText(passage);

  assert.equal(snippetsApi.summarizeText("Short note."), "Short note.");
  assert.ok(summary.length < passage.length);
  assert.match(summary, /Roham Tools saves highlighted text/);
  assert.match(summary, /Search and delete happen in the popup/);
  assert.notEqual(summary, "Roham Tools saves highlighted text on a page so you can find it later.");
});

test("explainText restates the selection in plain language", () => {
  const explanation = snippetsApi.explainText(
    "The popup can summarize a highlighted snippet. Copy Markdown uses the page URL."
  );
  assert.match(explanation, /In plain language/);
  assert.match(explanation, /small window/);
  assert.match(explanation, /selected/);
  assert.match(explanation, /saved note/);
  assert.match(explanation, /formatted text/i);
  assert.match(explanation, /page address/i);
  assert.match(explanation, /Extra detail: 13 words in 2 sentences/);
});

test("toMarkdown includes the selection, title, and URL", () => {
  const markdown = snippetsApi.toMarkdown({
    text: "Saved words",
    title: "Example",
    url: "https://example.com/page",
  });
  assert.equal(markdown, "Saved words\n\n[Example](https://example.com/page)");
});

test("filterSnippets matches text, title, or URL", () => {
  const snippets = [
    snippetsApi.createSnippet({ text: "alpha note", title: "One", url: "https://a.example", id: "a" }),
    snippetsApi.createSnippet({ text: "beta note", title: "Two", url: "https://b.example", id: "b" }),
  ];

  assert.deepEqual(
    snippetsApi.filterSnippets(snippets, "beta").map((item) => item.id),
    ["b"]
  );
  assert.deepEqual(
    snippetsApi.filterSnippets(snippets, "a.example").map((item) => item.id),
    ["a"]
  );
  assert.equal(snippetsApi.filterSnippets(snippets, "").length, 2);
});

test("deleteSnippet removes one saved item", async () => {
  const storage = createMemoryStorage();
  await snippetsApi.saveSnippet(storage, snippetsApi.createSnippet({ text: "keep", id: "keep" }));
  await snippetsApi.saveSnippet(storage, snippetsApi.createSnippet({ text: "drop", id: "drop" }));

  const remaining = await snippetsApi.deleteSnippet(storage, "drop");
  assert.deepEqual(remaining.map((item) => item.id), ["keep"]);
});

test("overlapping saves can drop a snippet unless writes are queued", async () => {
  function createSlowStorage() {
    const data = {};
    return {
      async get(key) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        return { [key]: data[key] };
      },
      async set(values) {
        await new Promise((resolve) => setTimeout(resolve, 20));
        Object.assign(data, values);
      },
    };
  }

  const raced = createSlowStorage();
  await Promise.all([
    snippetsApi.saveSnippet(raced, snippetsApi.createSnippet({ text: "one", id: "one" })),
    snippetsApi.saveSnippet(raced, snippetsApi.createSnippet({ text: "two", id: "two" })),
  ]);
  const racedList = await snippetsApi.loadSnippets(raced);
  assert.equal(racedList.length, 1);

  const queued = createSlowStorage();
  let chain = Promise.resolve();
  function enqueue(task) {
    const next = chain.then(task, task);
    chain = next.then(
      () => {},
      () => {}
    );
    return next;
  }

  await Promise.all([
    enqueue(() => snippetsApi.saveSnippet(queued, snippetsApi.createSnippet({ text: "one", id: "one" }))),
    enqueue(() => snippetsApi.saveSnippet(queued, snippetsApi.createSnippet({ text: "two", id: "two" }))),
  ]);
  const queuedList = await snippetsApi.loadSnippets(queued);
  assert.deepEqual(
    queuedList.map((item) => item.id).sort(),
    ["one", "two"]
  );
});
