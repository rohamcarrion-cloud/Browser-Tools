// Manifest V3 requires a service worker if you declare "background".
// This slice does not need background work: the content script writes
// chrome.storage.local, and the popup reads it. The worker stays empty
// so a learner can see that message passing is optional here.
