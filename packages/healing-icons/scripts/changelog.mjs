// Release helper (run by the Release workflow after the build):
//   1. Diffs the built icons.json against released-icons.txt (the names in the previous release),
//      records added/removed icons in history.json and updates the snapshot.
//   2. Renames the "## Unreleased" section of CHANGELOG.md to the new version (with today's date),
//      appends an "N new icons" line when icons were added, adds a fresh Unreleased section,
//      and writes the version's notes to the given file for the GitHub Release.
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

const pkgDir = path.resolve(fileURLToPath(import.meta.url), '../..');
const at = (f) => path.join(pkgDir, f);
const date = new Date().toISOString().slice(0, 10);

// 1. Icon history
const current = JSON.parse(await readFile(at('icons.json'), 'utf8')).map((i) => i.name).sort();
const previous = (await readFile(at('released-icons.txt'), 'utf8').catch(() => '')).split('\n').filter(Boolean);
const prevSet = new Set(previous);
const curSet = new Set(current);
const added = current.filter((n) => !prevSet.has(n));
const removed = previous.filter((n) => !curSet.has(n));
const history = JSON.parse(await readFile(at('history.json'), 'utf8').catch(() => '[]'));
history.unshift({ version, date, total: current.length, added, removed });
await writeFile(at('history.json'), JSON.stringify(history, null, 2) + '\n');
await writeFile(at('released-icons.txt'), current.join('\n') + '\n');

// 2. Changelog + release notes
const text = await readFile(at('CHANGELOG.md'), 'utf8');
const match = text.match(/## Unreleased\n([\s\S]*?)(?=\n## |$)/);
const lines = [match?.[1].trim()].filter(Boolean);
const list = (names) => (names.length > 12 ? `${names.slice(0, 12).join(', ')} and ${names.length - 12} more` : names.join(', '));
if (added.length) lines.push(`- **${added.length} new icon${added.length > 1 ? 's' : ''}**: ${list(added)}.`);
if (removed.length) lines.push(`- **Removed ${removed.length} icon${removed.length > 1 ? 's' : ''}**: ${list(removed)}.`);
const notes = lines.join('\n') || '- Maintenance release.';

const updated = match ? text.replace(match[0], `## Unreleased\n\n## ${version} - ${date}\n\n${notes}\n`) : text;
await writeFile(at('CHANGELOG.md'), updated);
await writeFile(notesFile, notes + '\n');
console.log(`CHANGELOG: ${version} - ${date} (+${added.length} / -${removed.length} icons)`);
