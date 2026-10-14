// Checks the generated packages (healing-icons and the @healing-icons/* component packages):
// every icon exists everywhere, exports resolve, generated types list every name,
// TypeScript consumers type-check, and each package stays within its size budget.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const coreDir = path.resolve(fileURLToPath(import.meta.url), '../..');
const packages = {
  'healing-icons': coreDir,
  '@healing-icons/react': path.resolve(coreDir, '../react'),
  '@healing-icons/vue': path.resolve(coreDir, '../vue'),
  '@healing-icons/svelte': path.resolve(coreDir, '../svelte'),
  '@healing-icons/elements': path.resolve(coreDir, '../elements'),
  '@healing-icons/angular': path.resolve(coreDir, '../angular'),
  '@healing-icons/react-native': path.resolve(coreDir, '../react-native'),
};
// Component packages and the file extension of their per-icon modules.
const components = { '@healing-icons/react': 'js', '@healing-icons/vue': 'js', '@healing-icons/svelte': 'svelte', '@healing-icons/angular': 'js',
  '@healing-icons/react-native': 'js',
};
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const icons = readJson(path.join(coreDir, 'icons.json'));
const { styles } = readJson(path.join(coreDir, 'data/meta.json'));

test('every icon has an SVG and a component module in each of its styles', () => {
  const missing = [];
  for (const icon of icons) {
    for (const style of icon.styles) {
      const files = [
        path.join(coreDir, `svg/${style}/${icon.name}.svg`),
        ...Object.entries(components).map(([fw, ext]) => path.join(packages[fw], `dist/${style}/${icon.component}.${ext}`)),
        path.join(packages['@healing-icons/elements'], `dist/${style}/${icon.name}.js`),
      ];
      missing.push(...files.filter((f) => !existsSync(f)));
    }
  }
  assert.deepEqual(missing.slice(0, 10), []);
});

test('every export target exists (patterns checked with a sample icon)', () => {
  for (const [name, dir] of Object.entries(packages)) {
    const { exports } = readJson(path.join(dir, 'package.json'));
    for (const [key, target] of Object.entries(exports)) {
      for (const t of typeof target === 'string' ? [target] : Object.values(target)) {
        const sample = key === './svg/*' ? 'outline/heart.svg' : name === '@healing-icons/elements' ? 'heart' : 'HeartIcon';
        const file = t.replace('*', sample);
        assert.ok(existsSync(path.join(dir, file)), `${name} ${key} -> ${file}`);
      }
    }
  }
});

test('IconName lists every icon and each DynamicIcon map covers every icon', () => {
  for (const dir of Object.values(packages)) {
    const names = readFileSync(path.join(dir, 'dist/names.d.ts'), 'utf8');
    for (const icon of icons) assert.ok(names.includes(`"${icon.name}"`), icon.name);
  }
  for (const fw of Object.keys(components)) {
    const count = styles.reduce(
      (n, s) =>
        n + (readFileSync(path.join(packages[fw], `dist/dynamic-imports/${s}.js`), 'utf8').match(/: \(\) => import\(/g) ?? []).length,
      0,
    );
    assert.equal(count, icons.reduce((n, i) => n + i.styles.length, 0), fw);
  }
});

test('package specifiers resolve like they do for users', () => {
  const require = createRequire(path.join(coreDir, 'package.json'));
  for (const spec of [
    'healing-icons',
    'healing-icons/svg/outline/heart.svg',
    'healing-icons/icons.json',
    '@healing-icons/react',
    '@healing-icons/react/fill',
    '@healing-icons/react/outline/HeartIcon',
    '@healing-icons/react/dynamic',
    '@healing-icons/vue',
    '@healing-icons/vue/fill/HeartIcon',
    '@healing-icons/vue/dynamic',
    '@healing-icons/svelte',
    '@healing-icons/svelte/fill/HeartIcon',
    '@healing-icons/svelte/dynamic',
    '@healing-icons/react-native',
    '@healing-icons/react-native/fill/HeartIcon',
    '@healing-icons/react-native/dynamic',
    '@healing-icons/angular',
    '@healing-icons/angular/outline-duo/HeartIcon',
    '@healing-icons/angular/dynamic',
    '@healing-icons/elements',
    '@healing-icons/elements/lazy',
    '@healing-icons/elements/glyph-duo/heart',
  ]) {
    assert.ok(require.resolve(spec), spec);
  }
});

test('TypeScript consumers: deep imports, IconName, DynamicIcon and props type-check (test/types)', () => {
  execFileSync('npx', ['tsc', '-p', 'test/types'], { cwd: coreDir, shell: true, encoding: 'utf8', stdio: 'pipe' });
});

test('sprite CLI: one <symbol> per icon, helpful errors', () => {
  const cli = (...args) => execFileSync(process.execPath, ['bin/healing-icons.js', ...args], { cwd: coreDir, encoding: 'utf8', stdio: 'pipe', maxBuffer: 1 << 26 });
  const sprite = cli('sprite', 'heart', 'airplay', '--style', 'glyph-duo');
  assert.match(sprite, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg">\n<symbol id="heart" viewBox="0 0 18 18"[^>]*>.*<\/symbol>\n<symbol id="airplay"/);
  assert.equal(sprite.match(/<symbol /g).length, 2);
  assert.doesNotMatch(sprite.split('\n')[1], /xmlns/);
  assert.equal(cli('sprite', '--all', '-s', 'fill').match(/<symbol /g).length, icons.filter((i) => i.styles.includes('fill')).length);
  assert.throws(() => cli('sprite', 'heart', 'not-an-icon'), /not in outline: not-an-icon/);
  assert.throws(() => cli('sprite', 'heart', '--style', 'duotone'), /unknown style "duotone"/);
});

test('search CLI: ranked names, JSON for tools, errors', () => {
  const cli = (...args) => execFileSync(process.execPath, ['bin/healing-icons.js', ...args], { cwd: coreDir, encoding: 'utf8', stdio: 'pipe' });
  assert.equal(cli('search', 'hart').split('\n')[0].split(/\s+/)[0], 'heart');
  const rows = JSON.parse(cli('search', 'trash', '--json', '-n', '3'));
  assert.equal(rows.length, 3);
  assert.deepEqual(Object.keys(rows[0]), ['name', 'component', 'category', 'styles', 'tags', 'aliases']);
  assert.equal(rows[0].name, 'trash');
  assert.throws(() => cli('search', 'zzqqxx'), /No icons match/);
  assert.throws(() => cli('search'), /what should I search for/);
});

test('healing-icons/search: synonyms, Vietnamese, typos, old names', async () => {
  const { rankIcons } = await import('healing-icons/search');
  const names = (q, list = icons) => rankIcons(list, q, (i) => i).map((i) => i.name);
  assert.equal(names('heart')[0], 'heart');
  assert.ok(names('nhà').includes('house'));
  assert.ok(names('hart').includes('heart'));
  const withAlias = icons.map((i) => (i.name === 'heart' ? { ...i, aliases: ['like-old'] } : i));
  assert.equal(names('like old', withAlias)[0], 'heart');
});

test('animations.css ships in every package and respects reduced motion', () => {
  for (const [name, dir] of Object.entries(packages)) {
    const css = readFileSync(path.join(dir, 'dist/animations.css'), 'utf8');
    assert.match(css, /\.hi-spin\b/, name);
    assert.match(css, /prefers-reduced-motion: reduce/, name);
    assert.equal(readJson(path.join(dir, 'package.json')).exports['./animations.css'], './dist/animations.css', name);
  }
});

// Unpacked MB / file count per package.
const BUDGET = { 'healing-icons': [12, 15000], '@healing-icons/react': [16, 16000], '@healing-icons/vue': [16, 16000], '@healing-icons/svelte': [16, 16000],
  '@healing-icons/elements': [12, 15000],
  '@healing-icons/angular': [14, 16000],
  '@healing-icons/react-native': [16, 16000],
};

for (const [name, dir] of Object.entries(packages)) {
  test(`${name} stays within its size budget`, () => {
    const [info] = JSON.parse(
      execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: dir, shell: true, encoding: 'utf8', maxBuffer: 1 << 30 }),
    );
    const mb = info.unpackedSize / 1e6;
    const [maxMb, maxFiles] = BUDGET[name];
    console.log(`  ${name}: ${mb.toFixed(1)} MB, ${info.entryCount} files`);
    assert.ok(mb < maxMb, `${name}: ${mb.toFixed(1)} MB exceeds ${maxMb} MB`);
    assert.ok(info.entryCount < maxFiles, `${name}: ${info.entryCount} files exceeds ${maxFiles}`);
  });
}
