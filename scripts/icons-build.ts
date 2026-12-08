// Pipeline icon: đọc icons/<style>/<category>/<name>.svg, tối ưu bằng SVGO,
// sinh dữ liệu cho website và báo cáo lỗi / thiếu style.
//
// Chạy: node --experimental-strip-types scripts/icons-build.ts
//
// Đầu ra (không commit, trừ báo cáo):
//   public/data/meta.<hash>.json      danh sách icon (tên, danh mục, style, tag) cho lưới
//   public/data/<style>/<category>.<hash>.json  { tên: phần thân SVG }, tải khi cần
//   src/generated/data-files.json     đường dẫn các file có hash (client import)
//   src/generated/icons.json          dữ liệu đầy đủ cho trang tĩnh (chỉ đọc ở server lúc build)
//   src/generated/ui-icons.ts         icon dùng trong giao diện website
//   reports/icons-report.md           báo cáo (có commit để xem lịch sử)
//
// Quy tắc giữ cho Đợt 2 (animation): KHÔNG gộp path, KHÔNG gộp group, KHÔNG đổi
// shape thành path, giữ id / class / data-* (id được thêm tiền tố tên icon).

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { optimize, type CustomPlugin } from "svgo";
import { STYLES, type IconMeta, type StyleId } from "../src/lib/icon-types.ts";
import { UI_ICONS } from "./ui-icons.ts";

const ROOT = path.resolve(import.meta.dirname, "..");
const ICONS_DIR = path.join(ROOT, "icons");
const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const BLACK = new Set(["black", "#000", "#000000"]);
const FORBIDDEN = new Set(["script", "foreignObject", "iframe", "object", "embed", "image"]);
const ROOT_DROP = ["width", "height", "x", "y", "xmlns:xlink", "version", "style", "class", "id", "xml:space", "enable-background"];
const VIEWBOX = "0 0 18 18";

type Issue = { level: "error" | "warning"; file: string; message: string };
const issues: Issue[] = [];
const rel = (f: string) => path.relative(ROOT, f).split(path.sep).join("/");

const readJson = <T,>(file: string, fallback: T): T => {
  try {
    return JSON.parse(readFileSync(path.join(ROOT, file), "utf8")) as T;
  } catch {
    return fallback;
  }
};
const tags = readJson<Record<string, string[]>>("data/tags.json", {});
const categoryLabels = readJson<Record<string, string>>("data/categories.json", {});

// Plugin chạy TRƯỚC preset-default: đổi màu đen thành currentColor (SVGO sẽ xoá
// fill="#000" vì là giá trị mặc định), lớp phụ duo dùng biến --hi-c2, kiểm tra an toàn.
function normalizePlugin(file: string, info: { viewBox?: string; colors: Set<string> }): CustomPlugin {
  return {
    name: "healingNormalize",
    fn: () => ({
      element: {
        enter(node, parent) {
          if (FORBIDDEN.has(node.name)) {
            issues.push({ level: "error", file: rel(file), message: `Có thẻ <${node.name}> không được phép, đã bỏ` });
            parent.children = parent.children.filter((c) => c !== node);
            return;
          }
          for (const [k, v] of Object.entries(node.attributes)) {
            if (/^on/i.test(k) || /^\s*javascript:/i.test(v)) {
              delete node.attributes[k];
              issues.push({ level: "error", file: rel(file), message: `Thuộc tính "${k}" không được phép, đã bỏ` });
            }
          }
          if (node.name === "svg" && parent.type === "root") {
            info.viewBox = node.attributes.viewBox;
            for (const k of ROOT_DROP) delete node.attributes[k];
            return;
          }
          const secondary = node.attributes["data-color"] === "color-2";
          for (const key of ["fill", "stroke", "stop-color"] as const) {
            const raw = node.attributes[key];
            if (!raw) continue;
            const v = raw.trim().toLowerCase();
            if (v === "none" || v === "currentcolor" || v.startsWith("url(")) continue;
            if (BLACK.has(v)) {
              if (secondary && key !== "stop-color") {
                // Lớp phụ: đổi màu riêng qua --hi-c2, mặc định theo màu chữ.
                delete node.attributes[key];
                const style = node.attributes.style ? `${node.attributes.style};` : "";
                node.attributes.style = `${style}${key}:var(--hi-c2,currentColor)`;
              } else {
                node.attributes[key] = "currentColor";
              }
            } else {
              info.colors.add(v);
            }
          }
          if (node.name === "stop" && !node.attributes["stop-color"]) node.attributes["stop-color"] = "currentColor";
        },
      },
    }),
  };
}

function optimizeSvg(source: string, name: string, file: string) {
  const info: { viewBox?: string; colors: Set<string> } = { colors: new Set() };
  const { data } = optimize(source, {
    path: file,
    multipass: true,
    plugins: [
      normalizePlugin(file, info),
      {
        name: "preset-default",
        params: {
          overrides: {
            // Giữ cấu trúc phần để làm animation ở Đợt 2.
            cleanupIds: false,
            collapseGroups: false,
            mergePaths: false,
            convertShapeToPath: false,
            moveElemsAttrsToGroup: false,
            moveGroupAttrsToElems: false,
            removeUnknownsAndDefaults: { keepDataAttrs: true, keepAriaAttrs: true },
          },
        },
      },
      "removeDimensions",
      "removeScripts",
      { name: "prefixIds", params: { prefix: name, delim: "-", prefixClassNames: false } },
    ],
  });
  if (info.viewBox !== VIEWBOX) {
    issues.push({ level: "error", file: rel(file), message: `viewBox là "${info.viewBox ?? "(không có)"}", cần "${VIEWBOX}"` });
  }
  if (info.colors.size) {
    issues.push({ level: "warning", file: rel(file), message: `Có màu khác đen, giữ nguyên: ${[...info.colors].join(", ")}` });
  }
  // Lấy phần thân bên trong <svg ...>...</svg>.
  const body = data.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return body;
}

const listDirs = (dir: string) =>
  readdirSync(dir).filter((d) => !d.startsWith(".") && statSync(path.join(dir, d)).isDirectory());

// ---- Đọc toàn bộ icon ----
type Entry = { name: string; category: string; bodies: Partial<Record<StyleId, string>> };
const icons = new Map<string, Entry>();
const unknownStyles = listDirs(ICONS_DIR).filter((s) => !STYLES.includes(s as StyleId));
for (const s of unknownStyles) {
  issues.push({ level: "error", file: `icons/${s}`, message: `Thư mục style lạ, bỏ qua (chỉ nhận: ${STYLES.join(", ")})` });
}

for (const style of STYLES) {
  const styleDir = path.join(ICONS_DIR, style);
  let categories: string[] = [];
  try {
    categories = listDirs(styleDir);
  } catch {
    issues.push({ level: "error", file: `icons/${style}`, message: "Thiếu cả thư mục style" });
    continue;
  }
  const seen = new Map<string, string>();
  for (const category of categories) {
    if (!NAME_RE.test(category)) {
      issues.push({ level: "error", file: `icons/${style}/${category}`, message: "Tên danh mục phải là kebab-case tiếng Anh" });
    }
    for (const fileName of readdirSync(path.join(styleDir, category))) {
      if (!fileName.endsWith(".svg")) continue;
      const file = path.join(styleDir, category, fileName);
      const name = fileName.slice(0, -4);
      if (!NAME_RE.test(name)) {
        issues.push({ level: "error", file: rel(file), message: "Tên icon phải là kebab-case tiếng Anh, bỏ qua" });
        continue;
      }
      if (seen.has(name)) {
        issues.push({ level: "error", file: rel(file), message: `Trùng tên với icons/${style}/${seen.get(name)}/${fileName}, bỏ qua` });
        continue;
      }
      seen.set(name, category);
      let body: string;
      try {
        body = optimizeSvg(readFileSync(file, "utf8"), name, file);
      } catch (err) {
        issues.push({ level: "error", file: rel(file), message: `Không đọc được SVG: ${(err as Error).message}` });
        continue;
      }
      const entry = icons.get(name) ?? { name, category, bodies: {} };
      if (entry.category !== category) {
        issues.push({ level: "warning", file: rel(file), message: `Khác danh mục với style khác (${entry.category}), dùng ${entry.category}` });
      }
      entry.bodies[style] = body;
      icons.set(name, entry);
    }
  }
}

const sorted = [...icons.values()].sort((a, b) => a.name.localeCompare(b.name));
const missing: Record<StyleId, string[]> = Object.fromEntries(STYLES.map((s) => [s, []])) as unknown as Record<StyleId, string[]>;
for (const icon of sorted) for (const s of STYLES) if (!icon.bodies[s]) missing[s].push(icon.name);
const noTags = sorted.filter((i) => !tags[i.name]?.length).map((i) => i.name);
const unknownCategoryLabels = [...new Set(sorted.map((i) => i.category))].filter((c) => !categoryLabels[c]);

// ---- Ghi dữ liệu ----
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 10);
const dataDir = path.join(ROOT, "public/data");
const genDir = path.join(ROOT, "src/generated");
rmSync(dataDir, { recursive: true, force: true });
mkdirSync(dataDir, { recursive: true });
mkdirSync(genDir, { recursive: true });

const meta: IconMeta[] = sorted.map((i) => ({
  n: i.name,
  c: i.category,
  s: STYLES.filter((s) => i.bodies[s]),
  t: tags[i.name] ?? [],
}));
const files: { meta: string; styles: Partial<Record<StyleId, Record<string, string>>> } = { meta: "", styles: {} };
const metaJson = JSON.stringify(meta);
files.meta = `/data/meta.${hash(metaJson)}.json`;
writeFileSync(path.join(ROOT, "public", files.meta), metaJson);

// Mỗi style tách theo danh mục: lưới chỉ tải danh mục đang hiện trên màn hình.
for (const style of STYLES) {
  const byCategory = new Map<string, Record<string, string>>();
  for (const icon of sorted) {
    const body = icon.bodies[style];
    if (!body) continue;
    const map = byCategory.get(icon.category) ?? {};
    map[icon.name] = body;
    byCategory.set(icon.category, map);
  }
  mkdirSync(path.join(dataDir, style), { recursive: true });
  const out: Record<string, string> = {};
  for (const [category, map] of byCategory) {
    const json = JSON.stringify(map);
    out[category] = `/data/${style}/${category}.${hash(json)}.json`;
    writeFileSync(path.join(ROOT, "public", out[category]), json);
  }
  files.styles[style] = out;
}

const categories = [...new Set(sorted.map((i) => i.category))].sort().map((slug) => ({
  slug,
  label: categoryLabels[slug] ?? slug,
  count: sorted.filter((i) => i.category === slug).length,
}));

writeFileSync(path.join(genDir, "data-files.json"), JSON.stringify({ ...files, total: sorted.length, categories }, null, 2));
writeFileSync(
  path.join(genDir, "icons.json"),
  JSON.stringify(sorted.map((i) => ({ ...meta.find((m) => m.n === i.name)!, b: i.bodies }))),
);

// Icon giao diện: chỉ các icon khai báo trong scripts/ui-icons.ts.
const uiOut: Record<string, string> = {};
for (const [key, { name, style }] of Object.entries(UI_ICONS)) {
  const body = icons.get(name)?.bodies[style];
  if (!body) {
    issues.push({ level: "error", file: "scripts/ui-icons.ts", message: `Icon giao diện "${key}" (${style}/${name}) không tồn tại` });
    continue;
  }
  uiOut[key] = body;
}
writeFileSync(
  path.join(genDir, "ui-icons.ts"),
  `// File sinh tự động bởi scripts/icons-build.ts. Không sửa tay.\n` +
    `export const UI_ICON_BODIES = ${JSON.stringify(uiOut, null, 2)} as const;\n` +
    `export type UiIconName = keyof typeof UI_ICON_BODIES;\n`,
);

// ---- Báo cáo ----
const errors = issues.filter((i) => i.level === "error");
const warnings = issues.filter((i) => i.level === "warning");
const lines: string[] = [
  "# Báo cáo icon",
  "",
  "File sinh tự động bởi `npm run icons`. Không sửa tay.",
  "",
  `- Tổng số icon: **${sorted.length}**, ${categories.length} danh mục`,
  ...STYLES.map((s) => `- ${s}: ${sorted.length - missing[s].length} icon, thiếu ${missing[s].length}`),
  `- Lỗi: ${errors.length}, cảnh báo: ${warnings.length}, icon chưa có tag: ${noTags.length}`,
  "",
];
const section = (title: string, items: string[]) => {
  if (!items.length) return;
  lines.push(`## ${title} (${items.length})`, "", ...items.map((x) => `- ${x}`), "");
};
section("Lỗi", errors.map((i) => `\`${i.file}\`: ${i.message}`));
for (const s of STYLES) section(`Thiếu style ${s}`, missing[s].map((n) => `\`${n}\``));
section("Danh mục chưa có tên hiển thị (data/categories.json)", unknownCategoryLabels.map((c) => `\`${c}\``));
section("Cảnh báo", warnings.map((i) => `\`${i.file}\`: ${i.message}`));
section("Icon chưa có tag (data/tags.json)", noTags.map((n) => `\`${n}\``));
mkdirSync(path.join(ROOT, "reports"), { recursive: true });
writeFileSync(path.join(ROOT, "reports/icons-report.md"), lines.join("\n"));

console.log(
  `icons: ${sorted.length} icon, ${categories.length} danh mục, ${errors.length} lỗi, ${warnings.length} cảnh báo` +
    ` (xem reports/icons-report.md)`,
);
