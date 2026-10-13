// Unit tests for lib/search.ts against the real icon metadata (node --test, Node strips the types).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { rankIcons, searchTerms } from "../lib/search.ts";

type Meta = { name: string; category: string; tags: string[] };
const require = createRequire(import.meta.url);
const icons: Meta[] = JSON.parse(readFileSync(require.resolve("healing-icons/icons.json"), "utf8"));
const search = (q: string) => rankIcons(icons, q, (i) => i).map((i) => i.name);

test("terms: punctuation ignored, Vietnamese diacritics folded", () => {
  assert.deepEqual(searchTerms("Arrow  left."), ["arrow", "left"]);
  assert.deepEqual(searchTerms("Nhà Đẹp"), ["nha", "dep"]);
});

test("exact name ranks first", () => {
  assert.equal(search("heart")[0], "heart");
  assert.equal(search("arrow left")[0], "arrow-left");
});

test("typos still find the icon", () => {
  assert.ok(search("hart").includes("heart"));
  assert.ok(search("calender").some((n) => n.startsWith("calendar")));
  assert.ok(search("setings").length > 0);
});

test("synonyms", () => {
  assert.ok(search("trash").some((n) => n.includes("delete") || n.includes("trash") || n.includes("bin")));
  assert.ok(search("home").some((n) => n.startsWith("house")));
});

test("Vietnamese words", () => {
  assert.ok(search("nhà").some((n) => n.startsWith("house")));
  assert.ok(search("xóa").length > 0);
  assert.ok(search("cài đặt").length > 0);
});

test("direct matches outrank synonyms and typos", () => {
  const r = search("house");
  assert.ok(r.indexOf("house") < r.findIndex((n) => !n.includes("house")) || r.every((n) => n.includes("house")));
});

test("nonsense finds nothing", () => {
  assert.deepEqual(search("zzqqxx"), []);
});

test("a typo of a whole word beats a match hidden inside another word", () => {
  assert.equal(search("hart")[0], "heart");
});

test("Vietnamese compounds are searched as one word", () => {
  const r = search("cài đặt");
  assert.ok(r.slice(0, 5).some((n) => n.startsWith("settings") || n.startsWith("gear") || n.startsWith("cog")), r.slice(0, 5).join());
});
