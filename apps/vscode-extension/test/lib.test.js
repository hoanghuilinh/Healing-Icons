const { test } = require('node:test');
const assert = require('node:assert/strict');
const { componentName, detectFramework, importEdit, parseRows, search, snippet } = require('../lib');

const [heart, arrow, two] = parseRows([
  ['heart', 'bookmarks-favorites', '<svg viewBox="0 0 18 18" fill="currentColor"><path d="M1"/></svg>', ['love', 'like']],
  ['arrow-left', 'arrows', '<svg viewBox="0 0 18 18"><path d="M2"/></svg>', ['back']],
  ['2fa', 'security', '<svg viewBox="0 0 18 18"></svg>', []],
]);

test('component names match the packages', () => {
  assert.equal(componentName('arrow-left'), 'ArrowLeftIcon');
  assert.equal(two.component, 'Icon2fa');
});

test('framework from language, project and setting', () => {
  assert.equal(detectFramework('typescriptreact'), 'react');
  assert.equal(detectFramework('javascriptreact', { reactNative: true }), 'react-native');
  assert.equal(detectFramework('html', { angular: true }), 'angular');
  assert.equal(detectFramework('html'), 'elements');
  assert.equal(detectFramework('markdown'), 'svg');
  assert.equal(detectFramework('typescriptreact', {}, 'vue'), 'vue');
});

test('snippets per framework', () => {
  assert.deepEqual(snippet('react', heart, 'fill'), { text: '<HeartIcon />', importLine: 'import { HeartIcon } from "@healing-icons/react/fill";' });
  assert.equal(snippet('svelte', arrow, 'outline').importLine, 'import ArrowLeftIcon from "@healing-icons/svelte/outline/ArrowLeftIcon";');
  assert.equal(snippet('elements', heart, 'outline').text, '<healing-icon name="heart"></healing-icon>');
  assert.equal(snippet('elements', heart, 'fill').text, '<healing-icon name="heart" variant="fill"></healing-icon>');
  assert.equal(snippet('angular', heart, 'fill').text, '<healing-icon [icon]="HeartIcon" />');
  assert.equal(snippet('svg', heart, 'fill').text, heart.svg);
});

test('imports go after the last import, after "use client", or not at all when present', () => {
  const imp = 'import { HeartIcon } from "@healing-icons/react/fill";';
  assert.deepEqual(importEdit('import a from "a";\nimport b from "b";\n\nexport {}', imp, 'react'), { line: 2, text: `${imp}\n` });
  assert.deepEqual(importEdit('"use client";\n\nexport {}', imp, 'react'), { line: 1, text: `${imp}\n` });
  assert.equal(importEdit(`${imp}\n<HeartIcon />`, imp, 'react'), null);
  assert.equal(importEdit('x', '', 'elements'), null);
});

test('Vue and Svelte imports go inside the script block, with its indentation', () => {
  const vue = '<template>\n  <div />\n</template>\n\n<script setup>\nimport { a } from "a";\n</script>\n';
  assert.deepEqual(importEdit(vue, 'import { HeartIcon } from "x";', 'vue'), { line: 6, text: 'import { HeartIcon } from "x";\n' });
  const svelte = '<script>\n  let { x } = $props();\n</script>\n\n<p />';
  assert.deepEqual(importEdit(svelte, 'import A from "a";', 'svelte'), { line: 1, text: '  import A from "a";\n' });
  assert.equal(importEdit('<template><div /></template>', 'import A from "a";', 'vue'), null);
});

test('search: all terms, name matches first', () => {
  assert.deepEqual(search([arrow, heart], 'love').map((i) => i.name), ['heart']);
  assert.deepEqual(search([heart, arrow], 'arrow').map((i) => i.name), ['arrow-left']);
  assert.equal(search([heart, arrow], '').length, 2);
});
