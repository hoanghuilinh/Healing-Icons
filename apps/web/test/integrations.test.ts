// Unit tests for lib/integrations.ts: the editor/design tool cards on the home page and in /docs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { TOOLS, liveTools } from "../lib/integrations.ts";

type Meta = { name: string; styles: string[] };
const require = createRequire(import.meta.url);
const icons: Meta[] = JSON.parse(readFileSync(require.resolve("healing-icons/icons.json"), "utf8"));

test("every tool has an outline icon from the set, text in both languages and https links", () => {
  for (const tool of TOOLS) {
    const icon = icons.find((i) => i.name === tool.icon);
    assert.ok(icon?.styles.includes("outline"), `${tool.id}: no outline icon "${tool.icon}"`);
    assert.ok(tool.text.en && tool.text.vi, tool.id);
    for (const link of tool.links) {
      assert.match(link.url, /^(https:\/\/|\/docs#)/, tool.id);
      assert.ok(link.label.en && link.label.vi, tool.id);
    }
  }
});

test("liveTools keeps only live links and drops tools without any", () => {
  const live = liveTools();
  for (const tool of live) {
    assert.ok(tool.links.length > 0, tool.id);
    assert.ok(tool.links.every((link) => link.live), tool.id);
  }
  const expected = TOOLS.filter((tool) => tool.links.some((link) => link.live)).map((tool) => tool.id);
  assert.deepEqual(
    live.map((tool) => tool.id),
    expected,
  );
  assert.ok(live.some((tool) => tool.id === "vscode"), "the VS Code extension is on the Marketplace");
});
