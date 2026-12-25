importScripts("lib/snippets.js");

// One writer avoids two tabs reading the same snippet list and overwriting each other.
let writeQueue = Promise.resolve();

function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.then(
    () => {},
    () => {}
  );
  return next;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || !message.type) {
    return undefined;
  }

  if (message.type === "saveSnippet") {
    enqueueWrite(() => RohamSnippets.saveSnippet(chrome.storage.local, message.snippet))
      .then((snippets) => sendResponse({ ok: true, snippets }))
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  if (message.type === "deleteSnippet") {
    enqueueWrite(() => RohamSnippets.deleteSnippet(chrome.storage.local, message.id))
      .then((snippets) => sendResponse({ ok: true, snippets }))
      .catch((error) => sendResponse({ ok: false, error: String(error) }));
    return true;
  }

  return undefined;
});
