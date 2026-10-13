#!/usr/bin/env node
// npx healing-icons sprite heart star --style fill --out public/icons.svg
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createSprite } from '../dist/sprite.js';

const pkgDir = path.resolve(fileURLToPath(import.meta.url), '../..');

const USAGE = `Usage:
  healing-icons sprite <name...> [--style <style>] [--out <file>]
  healing-icons sprite --all [--style <style>] [--out <file>]

Builds an SVG sprite with one <symbol id="<name>"> per icon. Use it as:
  <svg width="24" height="24"><use href="/icons.svg#heart"/></svg>

Options:
  -s, --style  outline (default), outline-duo, fill or glyph-duo
  -o, --out    output file (default: print to stdout)
  --all        every icon of the style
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
      style: { type: 'string', short: 's', default: 'outline' },
      out: { type: 'string', short: 'o' },
      all: { type: 'boolean', default: false },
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
if (command !== 'sprite') fail(`unknown command "${command}"\n\n${USAGE}`);

const { style, out, all } = args.values;
const icons = JSON.parse(await readFile(path.join(pkgDir, 'icons.json'), 'utf8'));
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
