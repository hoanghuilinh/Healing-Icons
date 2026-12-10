// Ghi preset của từng icon (style Outline) ra <OUT>/preset.json cho build.py. Chạy: node --experimental-strip-types preset.mts <OUT>
import { presetFor } from "../../src/lib/motion-presets.ts";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const icons = JSON.parse(readFileSync(root + "src/generated/icons.json", "utf8"));
const res: Record<string, unknown> = {};
for (const i of icons) res[i.n] = presetFor(i.n, i.c, "outline");
writeFileSync(out + "/preset.json", JSON.stringify(res));
console.log(Object.keys(res).length, "icon");
