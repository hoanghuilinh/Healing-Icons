#!/usr/bin/env node
// npx healing-icons search shopping cart --json
// npx healing-icons sprite heart star --style fill --out public/icons.svg
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { rankIcons } from '../dist/search.js';
import { createSprite } from '../dist/sprite.js';

const pkgDir = path.resolve(fileURLToPath(import.meta.url), '../..');

const USAGE = `Usage:
  healing-icons search <words...> [--style <style>] [--limit <n>] [--json]
  healing-icons sprite <name...> [--style <style>] [--out <file>]
  healing-icons sprite --all [--style <style>] [--out <file>]

search  Finds icons by name, tag, category or old name, like the website: synonyms,
        small typos and Vietnamese work ("trash", "hart", "gio hang"). Best match first.
sprite  Builds an SVG sprite with one <symbol id="<name>"> per icon. Use it as:
          <svg width="24" height="24"><use href="/icons.svg#heart"/></svg>

Options:
  -s, --style  outline, outline-duo, fill or glyph-duo (sprite: default outline;
               search: only icons that exist in that style)
  -o, --out    sprite output file (default: print to stdout)
  --all        sprite: every icon of the style
  -n, --limit  search: number of results (default 10)
  --json       search: print JSON (name, component, category, styles, tags, aliases)
  -h, --help   show this help`;

const fail = (message) => {
  console.error(`healing-icons: ${message}`);
  process.exit(1);
};

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      style: { type: 'string', short: 's' },
      out: { type: 'string', short: 'o' },
      all: { type: 'boolean', default: false },
      limit: { type: 'string', short: 'n', default: '10' },
      json: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
} catch (e) {
  fail(`${e.message}\n\n${USAGE}`);
}

const [command, ...names] = args.positionals;
if (args.values.help || !command) {
  console.log(USAGE);
  process.exit(0);
}
if (command !== 'sprite' && command !== 'search') fail(`unknown command "${command}"\n\n${USAGE}`);

const icons = JSON.parse(await readFile(path.join(pkgDir, 'icons.json'), 'utf8'));
const styles = [...new Set(icons.flatMap((i) => i.styles))];
if (args.values.style && !styles.includes(args.values.style)) {
  fail(`unknown style "${args.values.style}" (styles: ${styles.join(', ')})`);
}

if (command === 'search') {
  const query = names.join(' ');
  if (!query.trim()) fail(`what should I search for?\n\n${USAGE}`);
  const limit = Number(args.values.limit);
  if (!Number.isInteger(limit) || limit < 1) fail('--limit must be a positive whole number');
  const pool = args.values.style ? icons.filter((i) => i.styles.includes(args.values.style)) : icons;
  const found = rankIcons(pool, query, (i) => i);
  const shown = found.slice(0, limit);
  if (args.values.json) {
    const rows = shown.map(({ name, component, category, styles, tags, aliases = [] }) => ({ name, component, category, styles, tags, aliases }));
    console.log(JSON.stringify(rows, null, 2));
  } else if (!found.length) {
    console.error(`No icons match "${query}". Browse them all at https://healing-icons.vercel.app`);
    process.exitCode = 1;
  } else {
    const width = Math.max(...shown.map((i) => i.name.length));
    for (const i of shown) console.log(`${i.name.padEnd(width)}  ${i.category.padEnd(20)} ${i.styles.join(', ')}`);
    if (found.length > shown.length) console.error(`… and ${found.length - shown.length} more (--limit)`);
  }
  process.exit();
}

const { out, all } = args.values;
const style = args.values.style ?? 'outline';
const inStyle = new Set(icons.filter((i) => i.styles.includes(style)).map((i) => i.name));
if (!inStyle.size) fail(`unknown style "${style}"`);

const wanted = all ? [...inStyle] : [...new Set(names)];
if (!wanted.length) fail(`name at least one icon, or use --all\n\n${USAGE}`);
const missing = wanted.filter((n) => !inStyle.has(n));
if (missing.length) fail(`not in ${style}: ${missing.join(', ')}`);

const entries = await Promise.all(
  wanted.map(async (name) => [name, await readFile(path.join(pkgDir, 'svg', style, `${name}.svg`), 'utf8')]),
);
const sprite = createSprite(entries);

if (out) {
  await writeFile(out, sprite);
  console.error(`✔ ${out}: ${entries.length} icon(s), ${(Buffer.byteLength(sprite) / 1024).toFixed(1)} KB`);
} else {
  process.stdout.write(sprite);
}
