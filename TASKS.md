# Roham Tools tasks

Mark an item complete only after it has been checked.

## This pass: vertical slice

- [x] Manifest V3 project with storage permission, content script, and popup — `npm run validate` passed
- [x] Content script detects a non-empty text selection — unpacked Chrome check selected fixture text
- [x] Alt+R opens a floating menu with Save, Summarize, Explain, and Copy Markdown — menu appeared; later actions are visible and disabled
- [x] Save writes the snippet to chrome.storage.local — Save showed "Saved"; storage unit tests passed
- [x] Popup lists saved snippets — popup.html listed the saved fixture sentence
- [x] README explains the architecture for a learner — README.md replaced
- [x] Manifest validation and storage unit tests pass — `npm run check` passed (4/4 tests)

## Later

- [ ] Summarize menu action
- [ ] Explain menu action
- [ ] Copy Markdown menu action
- [ ] Search saved snippets in the popup
- [ ] Delete saved snippets from the popup
