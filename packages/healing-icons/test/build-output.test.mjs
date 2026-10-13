// Checks the generated package: every icon exists for every framework, exports resolve,
// generated types list every name, and the package stays within its size budget.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgDir = path.resolve(fileURLToPath(import.meta.url), '../..');
const pkg = JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
const icons = JSON.parse(readFileSync(path.join(pkgDir, 'icons.json'), 'utf8'));
const at = (...p) => path.join(pkgDir, ...p);

test('every icon has an SVG, a React and a Vue module in each of its styles', () => {
  const missing = [];
  for (const icon of icons) {
    for (const style of icon.styles) {
      for (const file of [`svg/${style}/${icon.name}.svg`, `dist/${style}/${icon.component}.js`, `dist/vue/${style}/${icon.component}.js`]) {
        if (!existsSync(at(file))) missing.push(file);
      }
    }
  }
  assert.deepEqual(missing.slice(0, 10), []);
});

test('every export target exists (patterns checked with a sample icon)', () => {
  const sample = { '*': 'HeartIcon', 'svg/*': 'outline/heart.svg' };
  for (const [key, target] of Object.entries(pkg.exports)) {
    const targets = typeof target === 'string' ? [target] : Object.values(target);
    for (const t of targets) {
      const file = key === './svg/*' ? t.replace('*', sample['svg/*']) : t.replace('*', sample['*']);
      assert.ok(existsSync(at(file)), `${key} -> ${file}`);
    }
  }
});

test('IconName lists every icon and DynamicIcon can load every icon', () => {
  const names = readFileSync(at('dist/names.d.ts'), 'utf8');
  for (const icon of icons) assert.ok(names.includes(`"${icon.name}"`), icon.name);
  const { styles } = JSON.parse(readFileSync(at('data/meta.json'), 'utf8'));
  const count = styles.reduce(
    (n, s) => n + (readFileSync(at(`dist/dynamic-imports/${s}.js`), 'utf8').match(/: \(\) => import\(/g) ?? []).length,
    0,
  );
  assert.equal(count, icons.reduce((n, i) => n + i.styles.length, 0));
});

test('self-reference imports resolve like they do for users', () => {
  const require = createRequire(at('package.json'));
  for (const spec of ['healing-icons', 'healing-icons/fill', 'healing-icons/outline/HeartIcon', 'healing-icons/vue/fill/HeartIcon', 'healing-icons/dynamic', 'healing-icons/svg/outline/heart.svg']) {
    // require.resolve follows the "default" condition of the exports map
    assert.ok(require.resolve(spec), spec);
  }
});

test('TypeScript consumers: deep imports, IconName, DynamicIcon and props type-check (test/types)', () => {
  execFileSync('npx', ['tsc', '-p', 'test/types'], { cwd: pkgDir, shell: true, encoding: 'utf8', stdio: 'pipe' });
});

test('package size stays within budget', () => {
  const [info] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: pkgDir, shell: true, encoding: 'utf8', maxBuffer: 1 << 30 }));
  const mb = info.unpackedSize / 1e6;
  console.log(`  unpacked ${mb.toFixed(1)} MB, ${info.entryCount} files`);
  assert.ok(mb < 45, `unpacked size ${mb.toFixed(1)} MB exceeds 45 MB`);
  assert.ok(info.entryCount < 50000, `${info.entryCount} files exceeds 50,000`);
});
