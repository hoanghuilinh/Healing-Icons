// Sinh gói @healing-icons/react vào packages/react/dist (không commit). Chạy sau npm run icons.
//   - Phần chạy: biên dịch src/lib/motion-core.ts, motion-runtime.ts, icon-component.ts bằng tsc (ESM + .d.ts).
//   - Mỗi icon x style một module dist/<style>/<tên>.js (createIcon + SVG + chuyển động đã tính sẵn: keyframe riêng hoặc preset),
//     dist/<style>/index.js gom cả style; "." là outline. "glyph-duo" là tên cũ của fill-duo (bản 0.x), giữ để không gãy import.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { presetFor, presetSpec } from "../src/lib/motion-presets.ts";
import type { KeyframeSpec } from "../src/lib/motion-core.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const PKG = path.join(ROOT, "packages/react");
const DIST = path.join(PKG, "dist");
const TMP = path.join(PKG, ".build");
const STYLES = ["outline", "outline-duo", "fill", "fill-duo"] as const;

rmSync(DIST, { recursive: true, force: true });
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
for (const f of ["motion-core.ts", "motion-runtime.ts", "icon-component.ts"]) cpSync(path.join(ROOT, "src/lib", f), path.join(TMP, f));
execFileSync(
  path.join(ROOT, "node_modules/.bin/tsc"),
  ["--target", "es2020", "--module", "esnext", "--moduleResolution", "bundler", "--lib", "es2022,dom", "--strict", "--skipLibCheck",
    "--declaration", "--rewriteRelativeImportExtensions", "--allowImportingTsExtensions", "--outDir", DIST,
    ...["motion-core.ts", "motion-runtime.ts", "icon-component.ts"].map((f) => path.join(TMP, f))],
  { stdio: "inherit" },
);
rmSync(TMP, { recursive: true, force: true });

const meta = JSON.parse(readFileSync(path.join(ROOT, "public/icons.json"), "utf8")) as { icons: { name: string; category: string; styles: string[] }[] };
const dataFiles = JSON.parse(readFileSync(path.join(ROOT, "src/generated/data-files.json"), "utf8")) as { motion: string };
const keyframes = JSON.parse(readFileSync(path.join(ROOT, "public", dataFiles.motion), "utf8")) as Record<string, KeyframeSpec>;
const pascal = (n: string) => n.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const compName = (n: string) => (/^\d/.test(n) ? `Icon${pascal(n)}` : `${pascal(n)}Icon`);

let files = 0, bytes = 0;
for (const style of STYLES) {
  const dir = path.join(DIST, style);
  mkdirSync(dir, { recursive: true });
  const index: string[] = [], types: string[] = ['import type { HealingIcon } from "../icon-component.js";'];
  for (const icon of meta.icons) {
    if (!icon.styles.includes(style)) continue;
    const svg = readFileSync(path.join(ROOT, "public/svg", style, `${icon.name}.svg`), "utf8");
    const body = svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, "").trim();
    const spec = keyframes[icon.name] ?? presetSpec(presetFor(icon.name, icon.category, style));
    const c = compName(icon.name);
    const js = `import { createIcon } from "../icon-component.js";\nexport const ${c} = /*#__PURE__*/ createIcon(${JSON.stringify(icon.name)}, ${JSON.stringify(body)}, ${JSON.stringify(spec)}, ${JSON.stringify(c)});\nexport default ${c};\n`;
    writeFileSync(path.join(dir, `${icon.name}.js`), js);
    files++;
    bytes += js.length;
    index.push(`export { ${c} } from "./${icon.name}.js";`);
    types.push(`export declare const ${c}: HealingIcon;`);
  }
  writeFileSync(path.join(dir, "index.js"), index.join("\n") + "\n");
  writeFileSync(path.join(dir, "index.d.ts"), types.join("\n") + "\n");
}
writeFileSync(path.join(DIST, "icon-module.d.ts"), 'import type { HealingIcon } from "./icon-component.js";\ndeclare const Icon: HealingIcon;\nexport default Icon;\n');
const root = 'export * from "./outline/index.js";\nexport { createIcon } from "./icon-component.js";\n';
writeFileSync(path.join(DIST, "index.js"), root);
writeFileSync(path.join(DIST, "index.d.ts"), root + 'export type { HealingIcon, IconProps, IconAnimation } from "./icon-component.js";\n');
console.log(`@healing-icons/react: ${files} module, ${(bytes / 1048576).toFixed(1)} MB`);
