(function () {
  const list = document.getElementById("snippet-list");
  const empty = document.getElementById("empty");
  const search = document.getElementById("search");
  let snippets = [];

  function formatTime(savedAt) {
    try {
      return new Date(savedAt).toLocaleString();
    } catch (_error) {
      return "";
    }
  }

  function render() {
    const visible = RohamSnippets.filterSnippets(snippets, search.value);
    list.replaceChildren();

    if (snippets.length === 0) {
      empty.hidden = false;
      empty.textContent = "No snippets yet.";
      return;
    }

    if (visible.length === 0) {
      empty.hidden = false;
      empty.textContent = "No matching snippets.";
      return;
    }

    empty.hidden = true;

    visible.forEach((snippet) => {
      const item = document.createElement("li");
      item.dataset.id = snippet.id;

      const text = document.createElement("p");
      text.className = "snippet-text";
      text.textContent = snippet.text;

      const meta = document.createElement("p");
      meta.className = "snippet-meta";
      meta.textContent = [snippet.title || snippet.url, formatTime(snippet.savedAt)]
        .filter(Boolean)
        .join(" · ");

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-snippet";
      remove.textContent = "Delete";
      remove.addEventListener("click", async () => {
        const response = await chrome.runtime.sendMessage({
          type: "deleteSnippet",
          id: snippet.id,
        });
        if (response && response.ok) {
          snippets = response.snippets;
          render();
        }
      });

      item.append(text, meta, remove);
      list.append(item);
    });
  }

  async function refresh() {
    snippets = await RohamSnippets.loadSnippets(chrome.storage.local);
    render();
  }

  search.addEventListener("input", render);
  refresh();
})();
