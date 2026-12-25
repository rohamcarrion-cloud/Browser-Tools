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

  root.RohamSnippets = {
    STORAGE_KEY,
    createSnippet,
    loadSnippets,
    saveSnippet,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
