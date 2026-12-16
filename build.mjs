// Builds the single-file app: src/index.html + src/styles.css + src/js/*.js -> Lapki.html and index.html.
// The result has no external dependencies, so it works offline when opened straight from disk.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const read = path => readFileSync(join(root, path), "utf8");

const scripts = readdirSync(join(root, "src/js")).filter(name => name.endsWith(".js")).sort();
const script = ['"use strict";', ...scripts.map(name => `/* ===== ${name} ===== */\n` + read("src/js/" + name).replace(/^"use strict";\s*/, ""))].join("\n");
// Optional: bake a Firebase web config into the page so every family device can sign in without pasting it.
const firebaseConfig = existsSync(join(root, "firebase-config.json")) ? JSON.stringify(JSON.parse(read("firebase-config.json"))) : "null";
const page = read("src/index.html")
  .replace("/*__STYLES__*/", () => read("src/styles.css").trim())
  .replace("/*__SCRIPT__*/", () => script.trim().replace("/*__FIREBASE_CONFIG__*/null", () => firebaseConfig));

if (page.includes("/*__STYLES__*/") || page.includes("/*__SCRIPT__*/")) throw new Error("Template placeholders were not replaced");
for (const target of ["Lapki.html", "index.html"]) writeFileSync(join(root, target), page);
console.log(`Built Lapki.html and index.html (${(page.length / 1024).toFixed(0)} KB, ${scripts.length} scripts)`);
