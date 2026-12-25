(function () {
  const list = document.getElementById("snippet-list");
  const empty = document.getElementById("empty");

  function formatTime(savedAt) {
    try {
      return new Date(savedAt).toLocaleString();
    } catch (_error) {
      return "";
    }
  }

  function render(snippets) {
    list.replaceChildren();
    empty.hidden = snippets.length > 0;

    snippets.forEach((snippet) => {
      const item = document.createElement("li");

      const text = document.createElement("p");
      text.className = "snippet-text";
      text.textContent = snippet.text;

      const meta = document.createElement("p");
      meta.className = "snippet-meta";
      meta.textContent = [snippet.title || snippet.url, formatTime(snippet.savedAt)]
        .filter(Boolean)
        .join(" · ");

      item.append(text, meta);
      list.append(item);
    });
  }

  async function refresh() {
    const snippets = await RohamSnippets.loadSnippets(chrome.storage.local);
    render(snippets);
  }

  refresh();
})();
