// Unit tests for lib/svg-tools.ts: customization and badges in the icon dialog.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addBadge, customizeSvg, svgToJsx, transformSvg } from "../lib/svg-tools.ts";

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" fill="currentColor"><path d="M1 1h16" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

test("badge: the icon is masked and the sign drawn in the corner", () => {
  const out = addBadge(ICON, "plus", "heart");
  assert.match(out, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 18 18" fill="currentColor">/);
  assert.match(out, /<mask id="heart-badge"[^>]*>.*<circle cx="14" cy="14" r="5" fill="black"\/>/);
  assert.match(out, /<g mask="url\(#heart-badge\)"><path d="M1 1h16"/);
  assert.match(out, /M14 11.25v5.5/);
  assert.match(out, /<\/svg>$/);
});

test("badge scales to other viewBoxes", () => {
  assert.match(addBadge(ICON.replace("0 0 18 18", "0 0 24 24"), "x", "a"), /scale\(1.3333333333333333 1.3333333333333333\)/);
});

test("badge follows color and stroke customization, but the slash cut-out keeps its width", () => {
  const out = customizeSvg(addBadge(ICON, "slash", "a"), { color: "#f00", strokeWidth: 2 });
  assert.doesNotMatch(out, /currentColor/);
  assert.match(out, /style="stroke-width:4.5"/);
  assert.doesNotMatch(out, /stroke-width="1.5"/);
});

test("markup without a viewBox is returned unchanged", () => {
  assert.equal(addBadge("<svg></svg>", "dot", "a"), "<svg></svg>");
});

test("geometry: size only keeps the viewBox", () => {
  assert.equal(
    transformSvg(ICON, { size: 24 }),
    '<svg width="24" height="24" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" fill="currentColor"><path d="M1 1h16" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  );
});

test("geometry: padding grows the viewBox so the icon fills size - 2 * padding", () => {
  // 24px with 3px padding: the 18-unit icon is drawn at 18px, so the box grows by 3 units per side.
  assert.match(transformSvg(ICON, { size: 24, padding: 3 }), /viewBox="-3 -3 24 24"/);
});

test("geometry: rotation and flips become one transform around the center", () => {
  const out = transformSvg(ICON, { size: 18, rotate: 90, flipX: true });
  assert.match(out, /<g transform="rotate\(90 9 9\) translate\(18 0\) scale\(-1 1\)"><path/);
  assert.match(out, /<\/g><\/svg>$/);
  assert.doesNotMatch(transformSvg(ICON, { size: 18, rotate: 360 }), /<g/);
});

test("svg to JSX", () => {
  assert.equal(
    svgToJsx('<svg class="a" viewBox="0 0 18 18"><path stroke-width="1.5" stroke-linecap="round" data-color="color-2"/></svg>'),
    '<svg className="a" viewBox="0 0 18 18"><path strokeWidth="1.5" strokeLinecap="round" data-color="color-2"/></svg>',
  );
});
