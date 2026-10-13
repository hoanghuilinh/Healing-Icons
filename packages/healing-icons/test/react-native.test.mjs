import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./react-native-loader.mjs', import.meta.url);

const { createElement: h } = await import('react');
const { renderToStaticMarkup: html } = await import('react-dom/server');
const { HeartIcon } = await import('@healing-icons/react-native');
const { HeartIcon: HeartFill } = await import('@healing-icons/react-native/fill');
const { AirplayIcon } = await import('@healing-icons/react-native/glyph-duo');
const { default: DeepHeart } = await import('@healing-icons/react-native/outline/HeartIcon');
const { DynamicIcon } = await import('@healing-icons/react-native/dynamic');
const { imports } = await import('../../react-native/dist/dynamic-imports.js');

test('renders react-native-svg components: 24px, black, hidden from screen readers', () => {
  const out = html(h(HeartIcon));
  assert.match(out, /^<rn-svg [^>]*width="24" height="24"/);
  assert.match(out, /viewBox="0 0 18 18"/);
  assert.match(out, /color="black"/);
  assert.match(out, /accessible="false"/);
  assert.match(out, /<rn-path [^>]*strokeWidth="1.5"/);
  assert.doesNotMatch(out, /data-/);
});

test('size, color and title', () => {
  const out = html(h(HeartFill, { size: 32, color: 'tomato', title: 'Favorite' }));
  assert.match(out, /width="32" height="32"/);
  assert.match(out, /color="tomato"/);
  assert.match(out, /accessibilityLabel="Favorite"/);
  assert.match(out, /accessibilityRole="image"/);
});

test('secondaryColor recolors only the duo layer; strokeWidth and absoluteStrokeWidth', () => {
  const duo = html(h(AirplayIcon, { secondaryColor: '#5eead4' }));
  assert.equal((duo.match(/#5eead4/g) ?? []).length, 1);
  assert.match(html(h(HeartIcon, { strokeWidth: 2 })), /strokeWidth="2"/);
  assert.match(html(h(HeartIcon, { size: 36, strokeWidth: 2, absoluteStrokeWidth: true })), /strokeWidth="1"/);
});

test('deep import is the same component', () => {
  assert.equal(DeepHeart, HeartIcon);
});

test('DynamicIcon renders the fallback first and its loaders resolve to components', async () => {
  assert.equal(html(h(DynamicIcon, { name: 'heart', fallback: h('i', null, '…') })), '<i>…</i>');
  const { icons } = await imports.fill();
  assert.equal((await icons.heart()).default, HeartFill);
});
