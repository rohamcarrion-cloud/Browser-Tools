# Roham Tools tasks

Mark an item complete only after it has been checked.

## Vertical slice

- [x] Manifest V3 project with storage permission, content script, and popup — `npm run validate` passed
- [x] Content script detects a non-empty text selection — unpacked Chrome check selected fixture text
- [x] Alt+R opens a floating menu with Save, Summarize, Explain, and Copy Markdown — menu appeared
- [x] Save writes the snippet to chrome.storage.local — Save showed "Saved"; storage unit tests passed
- [x] Popup lists saved snippets — popup.html listed the saved fixture sentence
- [x] README explains the architecture for a learner — README.md replaced
- [x] Manifest validation and storage unit tests pass — `npm run check` passed

## Full extension

- [x] Summarize menu action — extract kept the first, a later, and the last sentence, and was shorter than the selection
- [x] Explain menu action — menu restated each sentence in plain language, with counts as extra detail
- [x] Copy Markdown menu action — clipboard contained the selection, page title, and URL
- [x] Search saved snippets in the popup — miss showed "No matching snippets."; "floating menu" found the snippet
- [x] Delete saved snippets from the popup — Delete cleared the list and showed "No snippets yet."
- [x] README describes the completed architecture — README.md updated
- [x] `npm run check` and unpacked-extension browser check cover the new actions — 10/10 unit tests passed; browser check passed
