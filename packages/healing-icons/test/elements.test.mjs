import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';

// A browser-like global environment for the custom element.
const window = new Window();
for (const key of ['document', 'HTMLElement', 'customElements']) globalThis[key] = window[key];

// Already in the page before the script loads, like <healing-icon> in static HTML.
const early = document.createElement('healing-icon');
early.setAttribute('name', 'star');
document.body.append(early);

const { HealingIcon } = await import('@healing-icons/elements/lazy');
const { default: heartData } = await import('@healing-icons/elements/outline/heart');

const tick = () => new Promise((r) => setTimeout(r, 0));
const mount = (attrs) => {
  const el = document.createElement('healing-icon');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  document.body.append(el);
  return el;
};
const svgOf = (el) => el.shadowRoot.querySelector('svg');

test('defines <healing-icon>', () => {
  assert.equal(customElements.get('healing-icon'), HealingIcon);
});

test('registered icon renders right away: 24px, viewBox, aria-hidden', () => {
  const el = mount({ name: 'heart' });
  const svg = svgOf(el);
  assert.equal(svg.getAttribute('width'), '24');
  assert.equal(svg.getAttribute('viewBox'), heartData[0].viewBox);
  assert.equal(svg.querySelector('path').getAttribute('stroke-width'), '1.5');
  assert.equal(el.getAttribute('aria-hidden'), 'true');
});

test('attributes: size, color, label, stroke-width, absolute-stroke-width', () => {
  const el = mount({ name: 'heart', size: '36', color: 'tomato', label: 'Favorite', 'stroke-width': '2', 'absolute-stroke-width': '' });
  const svg = svgOf(el);
  assert.equal(svg.getAttribute('width'), '36');
  assert.equal(svg.getAttribute('color'), 'tomato');
  // 2px at 36px on an 18-unit viewBox = 1 unit
  assert.equal(svg.querySelector('path').getAttribute('stroke-width'), '1');
  assert.equal(el.getAttribute('role'), 'img');
  assert.equal(el.getAttribute('aria-label'), 'Favorite');
  assert.equal(el.hasAttribute('aria-hidden'), false);
});

test('lazy entry loads an unregistered icon, and attribute changes re-render', async () => {
  const el = mount({ name: 'airplay', variant: 'glyph-duo', 'secondary-color': '#5eead4' });
  assert.equal(svgOf(el), null);
  await tick();
  await tick();
  assert.equal(svgOf(el).querySelector('[data-color="color-2"]').getAttribute('fill'), '#5eead4');
  el.setAttribute('size', '48');
  assert.equal(svgOf(el).getAttribute('width'), '48');
});

test('elements that were on the page before the script loaded still render', async () => {
  await tick();
  assert.ok(svgOf(early));
});

test('unknown or unsafe names render nothing', async () => {
  const unknown = mount({ name: 'not-an-icon' });
  const unsafe = mount({ name: '../registry' });
  await tick();
  assert.equal(svgOf(unknown), null);
  assert.equal(svgOf(unsafe), null);
});
