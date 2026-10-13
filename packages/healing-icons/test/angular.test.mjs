import { test } from 'node:test';
import assert from 'node:assert/strict';
// The JIT compiler links the published (partially compiled) components at runtime.
import '@angular/compiler';
import { Component, enableProdMode, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { renderApplication } from '@angular/platform-server';
import { HealingIcon, HeartIcon } from '@healing-icons/angular';
import { HeartIcon as HeartFill } from '@healing-icons/angular/fill';
import { AirplayIcon } from '@healing-icons/angular/glyph-duo';
import DeepHeart from '@healing-icons/angular/outline/HeartIcon';
import { DynamicIcon } from '@healing-icons/angular/dynamic';

enableProdMode();

// Renders `template` on the server with `context` as the component's fields.
async function html(template, context = {}) {
  const App = Component({ selector: 'app-root', imports: [HealingIcon, DynamicIcon], template })(
    class {
      constructor() {
        Object.assign(this, { HeartIcon, HeartFill, AirplayIcon }, context);
      }
    },
  );
  const out = await renderApplication(
    (context) => bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] }, context),
    { document: '<!doctype html><html><body><app-root></app-root></body></html>', url: '/' },
  );
  return out.match(/<app-root[^>]*>([\s\S]*)<\/app-root>/)[1];
}

test('default render: 24px, viewBox, hidden from screen readers', async () => {
  const out = await html('<healing-icon [icon]="HeartIcon" />');
  assert.match(out, /<healing-icon [^>]*ngskiphydration/i);
  assert.match(out, /<svg [^>]*width="24" height="24"/);
  assert.match(out, /viewBox="0 0 18 18"/);
  assert.match(out, /stroke-width="1.5"/);
  assert.match(out, /aria-hidden="true"/);
});

test('inputs: size, color, title', async () => {
  const out = await html('<healing-icon [icon]="HeartFill" [size]="32" color="tomato" title="Favorite" />');
  assert.match(out, /width="32" height="32"/);
  assert.match(out, /color="tomato"/);
  assert.match(out, /role="img"/);
  assert.match(out, /<title>Favorite<\/title>/);
  assert.doesNotMatch(out, /aria-hidden/);
});

test('secondaryColor, strokeWidth and absoluteStrokeWidth', async () => {
  const duo = await html('<healing-icon [icon]="AirplayIcon" secondaryColor="#5eead4" />');
  assert.match(duo, /data-color="color-2"[^>]*fill="#5eead4"/);
  // Angular also renders static inputs as host attributes, so count inside the <svg> only.
  assert.equal((duo.match(/<svg[\s\S]*<\/svg>/)[0].match(/#5eead4/g) ?? []).length, 1);
  assert.match(await html('<healing-icon [icon]="HeartIcon" [strokeWidth]="2" />'), /stroke-width="2"/);
  // 2px at 36px on an 18-unit viewBox = 1 unit; the boolean input also accepts a bare attribute
  assert.match(
    await html('<healing-icon [icon]="HeartIcon" [size]="36" [strokeWidth]="2" absoluteStrokeWidth />'),
    /stroke-width="1"/,
  );
});

test('deep import is the same icon data', () => {
  assert.equal(DeepHeart, HeartIcon);
});

test('DynamicIcon loads the icon by name', async () => {
  const el = { setAttribute() {}, childNodes: [] };
  const drawn = [];
  // Drive the component directly: it draws nothing first, then the loaded icon.
  const icon = Object.create(DynamicIcon.prototype);
  Object.assign(icon, { name: 'heart', variant: 'fill', alive: true, loaded: null, host: el, draw: (i) => drawn.push(i) });
  icon.ngOnChanges();
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(drawn, [null, HeartFill]);
});
