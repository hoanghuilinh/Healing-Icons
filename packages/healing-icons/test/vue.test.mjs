import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { HeartIcon, createHealingIcons } from '@healing-icons/vue';
import { HeartIcon as HeartFill } from '@healing-icons/vue/fill';
import { AirplayIcon } from '@healing-icons/vue/glyph-duo';
import DeepHeart from '@healing-icons/vue/outline/HeartIcon';
import { DynamicIcon } from '@healing-icons/vue/dynamic';

const html = (vnode) => renderToString(createSSRApp({ render: () => vnode }));

test('default render: 24px, original SVG attribute names, hidden from screen readers', async () => {
  const out = await html(h(HeartIcon));
  assert.match(out, /width="24" height="24"/);
  assert.match(out, /stroke-width="1.5"/);
  assert.match(out, /aria-hidden="true"/);
  assert.doesNotMatch(out, /<!---->/);
});

test('props and fallthrough attributes', async () => {
  const out = await html(h(HeartFill, { size: 32, color: 'tomato', class: 'like', title: 'Favorite' }));
  assert.match(out, /width="32"/);
  assert.match(out, /color="tomato"/);
  assert.match(out, /class="like"/);
  assert.match(out, /role="img"/);
  assert.match(out, /<title>Favorite<\/title>/);
});

test('secondaryColor and strokeWidth', async () => {
  assert.match(await html(h(AirplayIcon, { secondaryColor: '#5eead4' })), /data-color="color-2"[^>]*fill="#5eead4"/);
  assert.match(await html(h(HeartIcon, { strokeWidth: 2 })), /stroke-width="2"/);
  assert.match(await html(h(HeartIcon, { size: 36, strokeWidth: 2, absoluteStrokeWidth: true })), /stroke-width="1"/);
});

test('deep import is the same component', () => {
  assert.equal(DeepHeart, HeartIcon);
});

test('DynamicIcon shows the fallback slot until the icon has loaded', async () => {
  const out = await html(h(DynamicIcon, { name: 'heart' }, { fallback: () => h('i', '…') }));
  // Vue SSR wraps slot fragments in <!--[--> … <!--]--> markers.
  assert.equal(out.replace(/<!--[[\]]-->/g, ''), '<i>…</i>');
});

test('createHealingIcons sets app-wide defaults; props on an icon still win', async () => {
  const app = createSSRApp({ render: () => [h(HeartIcon), h(HeartFill, { size: 40, absoluteStrokeWidth: false })] });
  app.use(createHealingIcons({ size: 20, color: 'teal', strokeWidth: 2 }));
  const out = await renderToString(app);
  const [first, second] = out.split('</svg>');
  assert.match(first, /width="20"/);
  assert.match(first, /color="teal"/);
  assert.match(first, /stroke-width="2"/);
  assert.match(second, /width="40"/);
});
