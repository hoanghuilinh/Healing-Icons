// Unit tests for lib/docs-markdown.ts: /docs.md and /llms.txt.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DOCS, fontFileUrl } from "../lib/docs.ts";
import { SITE, docsMarkdown, llmsTxt } from "../lib/docs-markdown.ts";

const STYLES = ["outline", "outline-duo", "fill", "glyph-duo"];

test("docs.md has every section, absolute links and no template leftovers", () => {
  const md = docsMarkdown(3504, STYLES);
  for (const s of DOCS) assert.ok(md.includes(`\n## ${s.title.en}\n`), s.id);
  assert.doesNotMatch(md, /\{n\}|\]\(\/|\]\(#/);
  assert.match(md, /3,504 icons/);
  assert.ok(md.includes(`](${SITE}/whats-new)`));
  assert.match(md, /```sh\nnpm install @healing-icons\/react\n```/);
  assert.match(md, /\| `strokeWidth` \| `1.5` \|/);
});

test("llms.txt: title, summary, a link per docs section", () => {
  const txt = llmsTxt(3504, STYLES, "0.8.0");
  assert.match(txt, /^# Healing Icons\n\n> 3,504 open-source/);
  assert.match(txt, /Current version: 0.8.0/);
  for (const s of DOCS) assert.ok(txt.includes(`(${SITE}/docs#${s.id})`), s.id);
  assert.match(txt, /npx healing-icons search/);
});

test("docs.md: icon font package and TTF downloads for every style", () => {
  const md = docsMarkdown(3504, STYLES);
  assert.match(md, /\| Icon font \| `@healing-icons\/font` \|/);
  for (const s of STYLES) assert.ok(md.includes(`(${fontFileUrl(s)})`), s);
  assert.match(fontFileUrl("fill"), /^https:\/\/cdn\.jsdelivr\.net\/npm\/@healing-icons\/font@\d+\.\d+\/dist\/healing-icons-fill\.ttf$/);
});
