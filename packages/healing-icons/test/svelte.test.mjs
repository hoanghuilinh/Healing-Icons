import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./svelte-loader.mjs', import.meta.url);

const { render } = await import('svelte/server');
const { HeartIcon } = await import('@healing-icons/svelte');
const { HeartIcon: HeartFill } = await import('@healing-icons/svelte/fill');
const { AirplayIcon } = await import('@healing-icons/svelte/glyph-duo');
const { default: DeepHeart } = await import('@healing-icons/svelte/outline/HeartIcon');
const { DynamicIcon } = await import('@healing-icons/svelte/dynamic');
const { imports } = await import('../../svelte/dist/dynamic-imports.js');

// Drop Svelte's hydration markers (<!--[-->, <!---->, …).
const html = (Component, props) => render(Component, { props }).body.replace(/<!--[^>]*-->/g, '');

test('default render: 24px, original SVG attribute names, hidden from screen readers', () => {
  const out = html(HeartIcon);
  assert.match(out, /^<svg [^>]*width="24" height="24"/);
  assert.match(out, /viewBox="0 0 18 18"/);
  assert.match(out, /stroke-width="1.5"/);
  assert.match(out, /aria-hidden="true"/);
  assert.match(out, /<path [^>]*d="M8.529/);
});

test('props and extra attributes reach the <svg>', () => {
  const out = html(HeartFill, { size: 32, color: 'tomato', class: 'like', title: 'Favorite', 'data-x': '1' });
  assert.match(out, /width="32" height="32"/);
  assert.match(out, /color="tomato"/);
  assert.match(out, /class="like"/);
  assert.match(out, /data-x="1"/);
  assert.match(out, /role="img"/);
  assert.match(out, /<title>Favorite<\/title>/);
  assert.doesNotMatch(out, /aria-hidden/);
});

test('secondaryColor and strokeWidth', () => {
  const duo = html(AirplayIcon, { secondaryColor: '#5eead4' });
  assert.match(duo, /data-color="color-2"[^>]*fill="#5eead4"/);
  assert.equal((duo.match(/#5eead4/g) ?? []).length, 1);
  assert.match(html(HeartIcon, { strokeWidth: 2 }), /stroke-width="2"/);
  assert.match(html(HeartIcon, { size: 36, strokeWidth: 2, absoluteStrokeWidth: true }), /stroke-width="1"/);
});

test('deep import is the same component', () => {
  assert.equal(DeepHeart, HeartIcon);
});

test('DynamicIcon renders nothing on the server and its loaders resolve to components', async () => {
  assert.equal(html(DynamicIcon, { name: 'heart' }), '');
  const { icons } = await imports.fill();
  assert.equal((await icons.heart()).default, HeartFill);
});
