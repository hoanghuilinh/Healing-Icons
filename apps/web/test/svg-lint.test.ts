import { test } from "node:test";
import assert from "node:assert/strict";
import { lintSvg } from "../lib/svg-lint.ts";

const OK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18"><path d="M1 1h16" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

test("a clean outline icon passes without changes", () => {
  const r = lintSvg(OK, "outline");
  assert.deepEqual([r.errors, r.warnings, r.fixed], [[], [], []]);
  assert.equal(r.svg, OK);
});

test("editor cruft, width/height and black are fixed automatically", () => {
  const raw = `<?xml version="1.0"?><!-- Generator: Sketch -->
<svg width="18px" height="18px" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg" xmlns:sketch="http://x" sketch:type="MSPage"><title>heart</title><path d="M1 1h16" fill="none" stroke="#000000" stroke-width="1.5"/></svg>`;
  const r = lintSvg(raw, "outline");
  assert.equal(r.errors.length, 0);
  assert.equal(r.fixed.length, 3);
  assert.ok(!/width="18px"|<title>|<\?xml|sketch/.test(r.svg));
  assert.ok(r.svg.includes('stroke="currentColor"'));
});

test("blocking problems", () => {
  assert.ok(lintSvg('<svg viewBox="0 0 18 18"><image href="a.png"/></svg>', "fill").errors.length);
  assert.ok(lintSvg('<svg><path d="M0 0"/></svg>', "fill").errors.some((e) => e.includes("viewBox")));
  assert.ok(lintSvg('<svg viewBox="0 0 18 18" onload="x()"></svg>', "fill").errors.length);
  assert.ok(lintSvg("<div/>", "fill").errors.length);
});

test("warnings: grid, stroke width, duo layer, multiple colors", () => {
  assert.ok(lintSvg('<svg viewBox="0 0 24 24"><path d="M0 0" stroke="currentColor" stroke-width="2"/></svg>', "outline").warnings.length === 2);
  assert.ok(lintSvg('<svg viewBox="0 0 18 18"><path d="M0 0"/></svg>', "glyph-duo").warnings.some((w) => w.includes("color-2")));
  assert.ok(lintSvg('<svg viewBox="0 0 18 18"><path fill="#f00" d="M0 0"/><path fill="#00f" d="M0 0"/></svg>', "fill").warnings.some((w) => w.includes("màu")));
});

test("duo icons keep their colors", () => {
  const duo = '<svg viewBox="0 0 18 18"><path fill="#000" d="M0 0"/><path data-color="color-2" fill="#000" opacity=".4" d="M0 0"/></svg>';
  assert.ok(lintSvg(duo, "glyph-duo").svg.includes('fill="#000"'));
});
