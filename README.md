# Roham Tools

Roham Tools is a Chrome Manifest V3 extension for learning. You highlight text on a page and press **Alt+R**. A small menu can save, summarize, explain, or copy that text as Markdown. Saved snippets stay in the browser. There is no backend.

## Load it in Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Open any webpage, highlight text, and press **Alt+R**.
5. Choose **Save**, **Summarize**, **Explain**, or **Copy Markdown**.
6. Click the Roham Tools icon to search or delete saved snippets.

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
- the extension may use `chrome.storage` and write to the clipboard

Manifest V3 also has a background service worker (`background.js`). Save and Delete send a message to this worker so only one write runs at a time. That keeps two tabs from overwriting each other's snippets.

### Content script

A content script is JavaScript that Chrome injects into web pages. `content.js` can see the page, including the current text selection.

It:

1. Remembers the latest non-empty selection (`mouseup` / `keyup`).
2. Listens for **Alt+R**.
3. Draws a small floating menu next to the selection.
4. Runs the chosen action on the highlighted text.

The four actions are local:

- **Save** asks the background worker to store the snippet.
- **Summarize** builds a short extract from the whole selection. It keeps the first sentence, the last sentence, and one middle sentence that shares the most important words with the rest of the passage. If that extract is still as long as the original, it drops the middle sentence or shortens the text. Short selections stay unchanged.
- **Explain** restates the selection sentence by sentence in plainer words, using a small local word list. Word and sentence counts are extra detail under that restatement. This is a limited local rewrite, not a language model, so it cannot understand every passage.
- **Copy Markdown** copies the selection plus a Markdown link with the page title and URL.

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

`lib/snippets.js` holds the shared helpers: create, load, save, delete, search, summarize, explain, and Markdown. The background worker uses the save and delete helpers. The content script and popup use the text and search helpers. Unit tests use a fake storage object with the same `get` / `set` methods.

### Popup

The popup is a tiny web page (`popup.html`, `popup.js`, `popup.css`) that opens when you click the toolbar icon. It reads `chrome.storage.local`, lists the saved snippets, and filters them as you type in Search. **Delete** asks the background worker to remove that snippet.

### Message flow

Summarize, Explain, and Copy Markdown stay in the content script. Save and Delete go through the background worker:

```text
Page selection
    -> content script (Alt+R)
    -> floating menu
         Save -----------> background worker -> chrome.storage.local
         Summarize ------> result text in the menu
         Explain --------> result text in the menu
         Copy Markdown --> clipboard
    -> popup reads storage
    -> Delete -----------> background worker -> chrome.storage.local
```

Because Summarize and Explain run in the content script, they stay on the page and need no network request. They do not call an API and they do not use a model.

## Files

| File | Role |
| --- | --- |
| `manifest.json` | Extension declaration |
| `background.js` | Serializes Save and Delete writes |
| `content.js` / `content.css` | Selection, Alt+R, floating menu, and menu actions |
| `lib/snippets.js` | Shared storage and text helpers |
| `popup.html` / `popup.js` / `popup.css` | Saved snippet list, search, and delete |
| `TASKS.md` | Checklist |
| `tests/` | Manifest check, unit tests, sample page |

## Checks

```bash
npm run check
```

That validates the manifest and runs the unit tests. A full browser check is: load the unpacked extension, use each menu action, then search and delete a snippet in the popup.

`tests/browser-check.mjs` automates that path when Playwright is installed.
