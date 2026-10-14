// Unit tests for lib/svg-tools.ts: customization and badges in the icon dialog.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addBadge, customizeSvg } from "../lib/svg-tools.ts";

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
