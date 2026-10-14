import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HeartIcon, HealingIconsProvider } from '@healing-icons/react';
import { HeartIcon as HeartFill } from '@healing-icons/react/fill';
import { AirplayIcon } from '@healing-icons/react/glyph-duo';
import DeepHeart from '@healing-icons/react/outline/HeartIcon';
import { DynamicIcon } from '@healing-icons/react/dynamic';
import { imports } from '../../react/dist/dynamic-imports.js';

const html = (el) => renderToStaticMarkup(el);

test('default render: 24px, viewBox, hidden from screen readers', () => {
  const out = html(h(HeartIcon));
  assert.match(out, /^<svg [^>]*width="24" height="24"/);
  assert.match(out, /viewBox="0 0 18 18"/);
  assert.match(out, /aria-hidden="true"/);
});

test('size, color, className and extra props reach the <svg>', () => {
  const out = html(h(HeartFill, { size: 32, color: 'tomato', className: 'like', 'data-x': '1' }));
  assert.match(out, /width="32" height="32"/);
  assert.match(out, /color="tomato"/);
  assert.match(out, /class="like"/);
  assert.match(out, /data-x="1"/);
});

test('title makes the icon an accessible image', () => {
  const out = html(h(HeartIcon, { title: 'Favorite' }));
  assert.match(out, /role="img"/);
  assert.match(out, /<title>Favorite<\/title>/);
  assert.doesNotMatch(out, /aria-hidden/);
});

test('secondaryColor recolors only the duo layer', () => {
  const out = html(h(AirplayIcon, { secondaryColor: '#5eead4' }));
  assert.match(out, /data-color="color-2"[^>]*fill="#5eead4"/);
  assert.equal((out.match(/#5eead4/g) ?? []).length, 1);
});

test('strokeWidth overrides stroked shapes; absoluteStrokeWidth converts px to viewBox units', () => {
  assert.match(html(h(HeartIcon)), /stroke-width="1.5"/);
  assert.match(html(h(HeartIcon, { strokeWidth: 2 })), /stroke-width="2"/);
  // 2px at 36px on an 18-unit viewBox = 1 unit
  assert.match(html(h(HeartIcon, { size: 36, strokeWidth: 2, absoluteStrokeWidth: true })), /stroke-width="1"/);
});

test('deep import is the same component', () => {
  assert.equal(DeepHeart, HeartIcon);
});

test('DynamicIcon renders the fallback first and its loaders resolve to components', async () => {
  assert.equal(html(h(DynamicIcon, { name: 'heart', fallback: h('i', null, '…') })), '<i>…</i>');
  const { icons } = await imports.fill();
  const Loaded = (await icons.heart()).default;
  assert.equal(Loaded, HeartFill);
});

test('HealingIconsProvider sets defaults; props on an icon still win', () => {
  const out = html(h(HealingIconsProvider, { size: 20, color: 'teal', strokeWidth: 2, variant: 'fill' }, h(HeartIcon), h(HeartFill, { size: 40 })));
  const [first, second] = out.split('</svg>');
  assert.match(first, /width="20" height="20"/);
  assert.match(first, /color="teal"/);
  assert.match(first, /stroke-width="2"/);
  assert.doesNotMatch(out, /variant=/);
  assert.match(second, /width="40"/);
  assert.match(html(h(HeartIcon)), /width="24"/);
});
