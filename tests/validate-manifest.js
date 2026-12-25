const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const manifestPath = path.join(root, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

const errors = [];

function expect(condition, message) {
  if (!condition) {
    errors.push(message);
  }
}

expect(manifest.manifest_version === 3, "manifest_version must be 3");
expect(manifest.name === "Roham Tools", "name must be Roham Tools");
expect(Array.isArray(manifest.permissions) && manifest.permissions.includes("storage"), "storage permission is required");
expect(manifest.permissions.includes("clipboardWrite"), "clipboardWrite permission is required for Copy Markdown");
expect(manifest.action && manifest.action.default_popup === "popup.html", "popup.html must be the action popup");
expect(Array.isArray(manifest.content_scripts) && manifest.content_scripts.length > 0, "content_scripts must be declared");

const files = [
  "manifest.json",
  "background.js",
  "content.js",
  "content.css",
  "popup.html",
  "popup.js",
  "popup.css",
  "lib/snippets.js",
];

files.forEach((file) => {
  expect(fs.existsSync(path.join(root, file)), "missing file: " + file);
});

const contentScript = manifest.content_scripts[0] || {};
(contentScript.js || []).forEach((file) => {
  expect(fs.existsSync(path.join(root, file)), "content script file missing: " + file);
});
(contentScript.css || []).forEach((file) => {
  expect(fs.existsSync(path.join(root, file)), "content script css missing: " + file);
});

if (errors.length) {
  console.error("Manifest validation failed:");
  errors.forEach((error) => console.error(" - " + error));
  process.exit(1);
}

console.log("Manifest validation passed.");
