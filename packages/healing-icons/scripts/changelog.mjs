// Release helper: renames the "## Unreleased" section of CHANGELOG.md to the new version
// (with today's date), adds a fresh empty Unreleased section, and writes the version's
// notes to the given file for the GitHub Release.
//
//   node scripts/changelog.mjs <version> <notes-file>
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const [tag, notesFile] = process.argv.slice(2);
const version = tag?.replace(/^v/, '');
if (!version || !notesFile) {
  console.error('usage: node scripts/changelog.mjs <version> <notes-file>');
  process.exit(1);
}

const file = path.resolve(fileURLToPath(import.meta.url), '../../CHANGELOG.md');
const text = await readFile(file, 'utf8');
const match = text.match(/## Unreleased\n([\s\S]*?)(?=\n## |$)/);
const notes = match?.[1].trim() || '- Maintenance release.';
const date = new Date().toISOString().slice(0, 10);

const updated = match
  ? text.replace(match[0], `## Unreleased\n\n## ${version} - ${date}\n\n${notes}\n`)
  : text;
await writeFile(file, updated);
await writeFile(notesFile, notes + '\n');
console.log(`CHANGELOG: ${version} - ${date}`);
