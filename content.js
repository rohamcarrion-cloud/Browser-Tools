(function () {
  const MENU_ID = "roham-tools-menu";
  let lastSelection = null;

  function readSelection() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      return null;
    }

    const text = selection.toString().trim();
    if (!text) {
      return null;
    }

    const rect = selection.getRangeAt(0).getBoundingClientRect();
    return { text, rect };
  }

  function hideMenu() {
    const existing = document.getElementById(MENU_ID);
    if (existing) {
      existing.remove();
    }
  }

  function placeMenu(menu, rect) {
    const top = Math.max(8, rect.bottom + window.scrollY + 8);
    const left = Math.max(8, rect.left + window.scrollX);
    menu.style.top = top + "px";
    menu.style.left = left + "px";
  }

  function showResult(menu, message, kind) {
    const result = menu.querySelector(".roham-tools-result");
    result.hidden = false;
    result.dataset.kind = kind || "status";
    result.textContent = message;
  }

  async function saveCurrentSnippet(text) {
    const snippet = RohamSnippets.createSnippet({
      text,
      url: location.href,
      title: document.title,
    });
    const response = await chrome.runtime.sendMessage({ type: "saveSnippet", snippet });
    if (!response || !response.ok) {
      throw new Error((response && response.error) || "Save failed");
    }
  }

  async function copyMarkdown(text) {
    const markdown = RohamSnippets.toMarkdown({
      text,
      title: document.title,
      url: location.href,
    });
    await navigator.clipboard.writeText(markdown);
    return markdown;
  }

  function showMenu(info) {
    hideMenu();

    const menu = document.createElement("div");
    menu.id = MENU_ID;
    menu.setAttribute("role", "menu");
    menu.innerHTML = [
      '<button type="button" data-action="save">Save</button>',
      '<button type="button" data-action="summarize">Summarize</button>',
      '<button type="button" data-action="explain">Explain</button>',
      '<button type="button" data-action="copy-markdown">Copy Markdown</button>',
      '<p class="roham-tools-result" hidden></p>',
    ].join("");

    placeMenu(menu, info.rect);
    document.documentElement.appendChild(menu);

    menu.querySelector('[data-action="save"]').addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      try {
        await saveCurrentSnippet(info.text);
        showResult(menu, "Saved", "status");
        setTimeout(hideMenu, 700);
      } catch (error) {
        showResult(menu, "Could not save", "error");
        console.error("Roham Tools save failed", error);
      }
    });

    menu.querySelector('[data-action="summarize"]').addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      showResult(menu, RohamSnippets.summarizeText(info.text), "summary");
    });

    menu.querySelector('[data-action="explain"]').addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      showResult(menu, RohamSnippets.explainText(info.text), "explain");
    });

    menu.querySelector('[data-action="copy-markdown"]').addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      try {
        await copyMarkdown(info.text);
        showResult(menu, "Copied Markdown", "status");
      } catch (error) {
        showResult(menu, "Could not copy", "error");
        console.error("Roham Tools copy failed", error);
      }
    });
  }

  document.addEventListener("mouseup", () => {
    lastSelection = readSelection();
  });

  document.addEventListener("keyup", () => {
    lastSelection = readSelection();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      hideMenu();
      return;
    }

    const isAltR = event.altKey && !event.ctrlKey && !event.metaKey && event.code === "KeyR";
    if (!isAltR) {
      return;
    }

    const info = readSelection() || lastSelection;
    if (!info) {
      return;
    }

    event.preventDefault();
    showMenu(info);
  });

  document.addEventListener("mousedown", (event) => {
    const menu = document.getElementById(MENU_ID);
    if (menu && !menu.contains(event.target)) {
      hideMenu();
    }
  });
})();
