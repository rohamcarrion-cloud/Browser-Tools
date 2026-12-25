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

  async function saveCurrentSnippet(text) {
    const snippet = RohamSnippets.createSnippet({
      text,
      url: location.href,
      title: document.title,
    });
    await RohamSnippets.saveSnippet(chrome.storage.local, snippet);
  }

  function showMenu(info) {
    hideMenu();

    const menu = document.createElement("div");
    menu.id = MENU_ID;
    menu.setAttribute("role", "menu");
    menu.innerHTML = [
      '<button type="button" data-action="save">Save</button>',
      '<button type="button" data-action="summarize" disabled title="Coming later">Summarize</button>',
      '<button type="button" data-action="explain" disabled title="Coming later">Explain</button>',
      '<button type="button" data-action="copy-markdown" disabled title="Coming later">Copy Markdown</button>',
      '<p class="roham-tools-status" hidden></p>',
    ].join("");

    placeMenu(menu, info.rect);
    document.documentElement.appendChild(menu);

    const status = menu.querySelector(".roham-tools-status");
    menu.querySelector('[data-action="save"]').addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      try {
        await saveCurrentSnippet(info.text);
        status.hidden = false;
        status.textContent = "Saved";
        setTimeout(hideMenu, 700);
      } catch (error) {
        status.hidden = false;
        status.textContent = "Could not save";
        console.error("Roham Tools save failed", error);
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
