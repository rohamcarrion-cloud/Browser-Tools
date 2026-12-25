# Roham Tools

Roham Tools is a Chrome Manifest V3 extension for learning. You highlight text on a page, press **Alt+R**, and save that snippet in the browser. There is no backend.

This first version is one complete path: select text, open the floating menu, save, then see the snippet in the popup.

## Load it in Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Open any webpage, highlight text, press **Alt+R**, then **Save**.
5. Click the Roham Tools icon to open the popup and see saved snippets.

On a Mac keyboard, Alt is the Option key.

Chrome does not inject content scripts into its own pages, such as `chrome://extensions`. Use a regular `http` or `https` page.

## Architecture

Chrome extensions are small programs that the browser loads. This project is split into a few files so each part has one job.

### Manifest

`manifest.json` is the table of contents. It tells Chrome:

- this is Manifest V3 (`"manifest_version": 3`)
- the name is Roham Tools
- the toolbar button opens `popup.html`
- `content.js` and `content.css` run on every page (`"<all_urls>"`)
- the extension may use `chrome.storage` (`"permissions": ["storage"]`)

Manifest V3 also has a background service worker (`background.js`). This slice leaves it empty on purpose. Saving does not need a background script.

### Content script

A content script is JavaScript that Chrome injects into web pages. `content.js` can see the page, including the current text selection.

It:

1. Remembers the latest non-empty selection (`mouseup` / `keyup`).
2. Listens for **Alt+R**.
3. Draws a small floating menu next to the selection.
4. On **Save**, writes a snippet with `chrome.storage.local`.

The menu also shows Summarize, Explain, and Copy Markdown. Those buttons are disabled until a later pass.

`content.css` styles only that floating menu. The menu uses a very high `z-index` so it can sit above the page.

### Storage

`chrome.storage.local` is a key/value store that stays on this computer. Roham Tools keeps one key, `snippets`, whose value is an array.

Each snippet looks like this:

```js
{
  id: "snip-...",
  text: "the highlighted words",
  url: "https://example.com/page",
  title: "Page title",
  savedAt: 1710000000000
}
```

`lib/snippets.js` holds the storage helpers: create a snippet, load the list, and save a new item at the front of the list. The content script and the popup both use these helpers. Unit tests use a fake storage object with the same `get` / `set` methods.

### Popup

The popup is a tiny web page (`popup.html`, `popup.js`, `popup.css`) that opens when you click the toolbar icon. It reads `chrome.storage.local` and lists the saved snippets. Search and delete come later.

### Message flow

This slice does not send messages between scripts. The content script and the popup share storage:

```text
Page selection
    -> content script (Alt+R)
    -> floating menu Save
    -> chrome.storage.local  { snippets: [...] }
    -> popup reads the same key and lists the items
```

A later feature, such as Summarize, may use `chrome.runtime.sendMessage` if the work should happen in the background worker. Saving does not need that extra hop.

## Files

| File | Role |
| --- | --- |
| `manifest.json` | Extension declaration |
| `background.js` | Empty Manifest V3 service worker |
| `content.js` / `content.css` | Selection, Alt+R, floating menu, Save |
| `lib/snippets.js` | Shared storage helpers |
| `popup.html` / `popup.js` / `popup.css` | Saved snippet list |
| `TASKS.md` | Checklist for this slice and later work |
| `tests/` | Manifest check, storage tests, sample page |

## Checks

```bash
npm run check
```

That validates the manifest and runs the storage unit tests. A full browser check is: load the unpacked extension, save a highlight, and confirm the popup lists it.

`tests/browser-check.mjs` automates that path when Playwright is installed. Summarize, Explain, Copy Markdown, search, and delete are listed in `TASKS.md` for later.
