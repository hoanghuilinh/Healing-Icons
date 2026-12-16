// Sinh 3 gói npm vào packages/<gói>/dist (không commit). Chạy sau npm run icons.
//   @healing-icons/react, @healing-icons/vue, @healing-icons/svelte: cùng dữ liệu, cùng phần chạy chuyển động với website.
//   - Phần chạy: src/lib/motion-core.ts + motion-runtime.ts (+ icon-component.ts cho React) biên dịch bằng tsc (ESM + .d.ts);
//     Vue (packages/vue/src) và Svelte (packages/svelte/src) chép thẳng.
//   - Mỗi icon x style một module dist/<style>/<tên>.js (.svelte với Svelte): SVG + chuyển động tính sẵn (keyframe riêng
//     hoặc preset). dist/<style>/index.js gom cả style; "." là outline. "glyph-duo" là tên cũ của fill-duo (bản 0.x).
// Chỉ một gói: npm run packages:build -- react
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { presetFor, presetSpec } from "../src/lib/motion-presets.ts";
import { withFit, type KeyframeSpec } from "../src/lib/motion-core.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const STYLES = ["outline", "outline-duo", "fill", "fill-duo"] as const;
type Kind = "react" | "vue" | "svelte";
const KINDS: Kind[] = process.argv.length > 2 ? (process.argv.slice(2) as Kind[]) : ["react", "vue", "svelte"];
// Gói React dùng hook: mọi module JS mở đầu bằng "use client" để import thẳng trong React Server Component
// (Next.js App Router) mà không cần tự bọc. Bundler khác bỏ qua chỉ thị này.
const USE_CLIENT = '"use client";\n';

const meta = JSON.parse(readFileSync(path.join(ROOT, "public/icons.json"), "utf8")) as { icons: { name: string; category: string; styles: string[] }[] };
const dataFiles = JSON.parse(readFileSync(path.join(ROOT, "src/generated/data-files.json"), "utf8")) as { motion: string };
const { __fit: fits = {}, ...keyframes } = JSON.parse(readFileSync(path.join(ROOT, "public", dataFiles.motion), "utf8")) as Record<string, KeyframeSpec> & { __fit?: Record<string, number> };
const pascal = (n: string) => n.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const compName = (n: string) => (/^\d/.test(n) ? `Icon${pascal(n)}` : `${pascal(n)}Icon`);

// Icon đã xoá hoặc đổi tên (data/renamed.json, tên cũ: tên mới): gói giữ tên cũ làm alias @deprecated
// trỏ sang icon mới, để code đang dùng không hỏng khi nâng bản nhỏ. vercel.json chuyển hướng link cũ tương ứng.
const renamed = JSON.parse(readFileSync(path.join(ROOT, "data/renamed.json"), "utf8")) as Record<string, string>;

// Dữ liệu từng icon x style, dùng chung cho cả 3 gói.
const items = STYLES.flatMap((style) =>
  meta.icons
    .filter((icon) => icon.styles.includes(style))
    .map((icon) => {
      const svg = readFileSync(path.join(ROOT, "public/svg", style, `${icon.name}.svg`), "utf8");
      return {
        style,
        name: icon.name,
        comp: compName(icon.name),
        body: svg.replace(/^<svg[^>]*>|<\/svg>\s*$/g, "").trim(),
        spec: withFit(keyframes[icon.name] ?? presetSpec(presetFor(icon.name, icon.category, style)), (fits as Record<string, number>)[icon.name]),
      };
    }),
);

/** Biên dịch các file .ts của src/lib sang ESM + .d.ts vào dist (import ".ts" đổi thành ".js"). */
function compile(files: string[], dist: string) {
  const tmp = path.join(dist, "..", ".build");
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  for (const f of files) cpSync(path.join(ROOT, "src/lib", f), path.join(tmp, f));
  execFileSync(
    path.join(ROOT, "node_modules/.bin/tsc"),
    ["--target", "es2020", "--module", "esnext", "--moduleResolution", "bundler", "--lib", "es2022,dom", "--strict", "--skipLibCheck",
      "--declaration", "--rewriteRelativeImportExtensions", "--allowImportingTsExtensions", "--outDir", dist, ...files.map((f) => path.join(tmp, f))],
    { stdio: "inherit" },
  );
  rmSync(tmp, { recursive: true, force: true });
}

for (const kind of KINDS) {
  const pkg = path.join(ROOT, "packages", kind);
  const dist = path.join(pkg, "dist");
  rmSync(dist, { recursive: true, force: true });
  if (kind === "react") {
    compile(["motion-core.ts", "motion-runtime.ts", "icon-component.ts"], dist);
    const comp = path.join(dist, "icon-component.js");
    writeFileSync(comp, USE_CLIENT + readFileSync(comp, "utf8"));
  }
  else {
    compile(["motion-core.ts", "motion-runtime.ts"], dist);
    cpSync(path.join(pkg, "src"), dist, { recursive: true });
  }
  // Module "phần chạy" mà icon import, và kiểu HealingIcon.
  const runtime = { react: "../icon-component.js", vue: "../create-icon.js", svelte: "../Icon.svelte" }[kind];
  const typesFrom = { react: "../icon-component.js", vue: "../create-icon.js", svelte: "../types.js" }[kind];
  const head = kind === "react" ? USE_CLIENT : "";
  let files = 0, bytes = 0;
  for (const style of STYLES) {
    const dir = path.join(dist, style);
    mkdirSync(dir, { recursive: true });
    const index: string[] = [], types: string[] = [`import type { HealingIcon } from "${typesFrom}";`];
    for (const it of items.filter((x) => x.style === style)) {
      const args = `${JSON.stringify(it.body)}, ${JSON.stringify(it.spec)}`;
      let file: string, src: string;
      if (kind === "svelte") {
        file = `${it.name}.svelte`;
        src = `<script module>\n  const body = ${JSON.stringify(it.body)};\n  const spec = ${JSON.stringify(it.spec)};\n</script>\n\n<script>\n  import Icon from "${runtime}";\n  let props = $props();\n</script>\n\n<Icon {...props} name="${it.name}" {body} {spec} />\n`;
        index.push(`export { default as ${it.comp} } from "./${file}";`);
      } else {
        file = `${it.name}.js`;
        src = `${head}import { createIcon } from "${runtime}";\nexport const ${it.comp} = /*#__PURE__*/ createIcon(${JSON.stringify(it.name)}, ${args}, ${JSON.stringify(it.comp)});\nexport default ${it.comp};\n`;
        index.push(`export { ${it.comp} } from "./${file}";`);
      }
      writeFileSync(path.join(dir, file), src);
      files++;
      bytes += src.length;
      types.push(`export declare const ${it.comp}: HealingIcon;`);
    }
    for (const [from, to] of Object.entries(renamed)) {
      const target = items.find((x) => x.style === style && x.name === to);
      if (!target || items.some((x) => x.style === style && x.name === from)) continue;
      const alias = compName(from);
      const ext = kind === "svelte" ? "svelte" : "js";
      writeFileSync(path.join(dir, `${from}.${ext}`), kind === "svelte"
        ? `<!-- @deprecated ${from} was renamed to ${to} -->\n<script>\n  import Icon from "./${to}.svelte";\n  let props = $props();\n</script>\n\n<Icon {...props} />\n`
        : `${head}/** @deprecated Use ${target.comp}. */\nexport { ${target.comp} as ${alias}, default } from "./${to}.js";\n`);
      index.push(kind === "svelte" ? `export { default as ${alias} } from "./${to}.svelte";` : `export { ${target.comp} as ${alias} } from "./${to}.js";`);
      types.push(`/** @deprecated Use ${target.comp} (${from} was renamed to ${to}). */\nexport declare const ${alias}: HealingIcon;`);
    }
    writeFileSync(path.join(dir, "index.js"), head + index.join("\n") + "\n");
    writeFileSync(path.join(dir, "index.d.ts"), types.join("\n") + "\n");
  }
  writeFileSync(path.join(dist, "icon-module.d.ts"), `import type { HealingIcon } from "${typesFrom.replace("../", "./")}";\ndeclare const Icon: HealingIcon;\nexport default Icon;\n`);
  const extra = { react: 'export { createIcon } from "./icon-component.js";\n', vue: 'export { createIcon } from "./create-icon.js";\n', svelte: "" }[kind];
  const typeExports = { react: "./icon-component.js", vue: "./create-icon.js", svelte: "./types.js" }[kind];
  writeFileSync(path.join(dist, "index.js"), head + 'export * from "./outline/index.js";\n' + extra);
  writeFileSync(path.join(dist, "index.d.ts"), 'export * from "./outline/index.js";\n' + extra + `export type { HealingIcon, IconProps, IconAnimation } from "${typeExports}";\n`);
  console.log(`@healing-icons/${kind}: ${files} module, ${(bytes / 1048576).toFixed(1)} MB`);
}
