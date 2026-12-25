(function (root) {
  const STORAGE_KEY = "snippets";

  function createSnippet({ text, url, title, now, id }) {
    const trimmed = String(text || "").trim();
    if (!trimmed) {
      throw new Error("Snippet text is empty");
    }

    return {
      id: id || "snip-" + String(now || Date.now()) + "-" + Math.random().toString(16).slice(2, 8),
      text: trimmed,
      url: url || "",
      title: title || "",
      savedAt: now || Date.now(),
    };
  }

  async function loadSnippets(storage) {
    const data = await storage.get(STORAGE_KEY);
    return Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : [];
  }

  async function saveSnippet(storage, snippet) {
    const snippets = await loadSnippets(storage);
    const next = [snippet, ...snippets];
    await storage.set({ [STORAGE_KEY]: next });
    return next;
  }

  async function deleteSnippet(storage, id) {
    const snippets = await loadSnippets(storage);
    const next = snippets.filter((snippet) => snippet.id !== id);
    await storage.set({ [STORAGE_KEY]: next });
    return next;
  }

  function splitSentences(text) {
    return String(text || "")
      .trim()
      .split(/(?<=[.!?])\s+/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  function summarizeText(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) {
      return "";
    }

    const sentences = splitSentences(trimmed);
    if (sentences.length <= 1 && trimmed.length <= 140) {
      return trimmed;
    }

    const first = sentences[0] || trimmed;
    if (first.length <= 140) {
      return sentences.length > 1 ? first + " …" : first;
    }

    return first.slice(0, 137).trim() + "…";
  }

  function explainText(text) {
    const trimmed = String(text || "").trim();
    const words = trimmed ? trimmed.split(/\s+/) : [];
    const sentences = splitSentences(trimmed);
    const preview = words.slice(0, 12).join(" ");
    const suffix = words.length > 12 ? "…" : "";

    return (
      "This selection has " +
      words.length +
      " word" +
      (words.length === 1 ? "" : "s") +
      " in " +
      sentences.length +
      " sentence" +
      (sentences.length === 1 ? "" : "s") +
      '. It starts with: "' +
      preview +
      suffix +
      '"'
    );
  }

  function toMarkdown({ text, title, url }) {
    const body = String(text || "").trim();
    const label = String(title || url || "Source").trim();
    const href = String(url || "").trim();
    if (!href) {
      return body;
    }
    return body + "\n\n[" + label + "](" + href + ")";
  }

  function filterSnippets(snippets, query) {
    const needle = String(query || "")
      .trim()
      .toLowerCase();
    if (!needle) {
      return snippets.slice();
    }

    return snippets.filter((snippet) => {
      const haystack = [snippet.text, snippet.title, snippet.url].join(" ").toLowerCase();
      return haystack.includes(needle);
    });
  }

  root.RohamSnippets = {
    STORAGE_KEY,
    createSnippet,
    loadSnippets,
    saveSnippet,
    deleteSnippet,
    summarizeText,
    explainText,
    toMarkdown,
    filterSnippets,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
