// Checks the plugin without opening Figma (run in CI): `node apps/figma-plugin/check.mjs`.
// - manifest.json parses and the files it points to exist
// - code.js and the <script> in ui.html parse
// - every URL the UI fetches is in networkAccess.allowedDomains (Figma blocks the rest)
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";

const dir = dirname(fileURLToPath(import.meta.url));
const read = (file) => readFileSync(join(dir, file), "utf8");
const errors = [];

const manifest = JSON.parse(read("manifest.json"));
for (const key of ["name", "id", "api", "main", "ui", "editorType"]) {
  if (!manifest[key]) errors.push(`manifest.json: missing "${key}"`);
}
for (const file of [manifest.main, manifest.ui]) {
  if (file && !existsSync(join(dir, file))) errors.push(`manifest.json points to ${file}, which does not exist`);
}

function parse(source, name) {
  try {
    new Script(source, { filename: name });
  } catch (error) {
    errors.push(`${name}: ${error.message}`);
  }
}

parse(read(manifest.main), manifest.main);
const ui = read(manifest.ui);
const scripts = [...ui.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
if (scripts.length === 0) errors.push(`${manifest.ui}: no inline <script> found`);
scripts.forEach((source, i) => parse(source, `${manifest.ui} <script> #${i + 1}`));

const allowed = manifest.networkAccess?.allowedDomains ?? [];
for (const [url] of ui.matchAll(/https:\/\/[a-z0-9.-]+/gi)) {
  if (!allowed.some((domain) => url === domain || url.startsWith(`${domain}/`))) {
    errors.push(`${manifest.ui} uses ${url}, which is not in networkAccess.allowedDomains`);
  }
}

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join("\n"));
  process.exit(1);
}
console.log(`✓ Figma plugin OK (${manifest.main}, ${manifest.ui}, ${scripts.length} script block(s))`);
