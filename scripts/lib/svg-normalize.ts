// Chuẩn hoá một file SVG icon (dùng chung cho build và import).
// Giữ cấu trúc phần cho animation: không gộp path / group, giữ id, class, data-*.

import { optimize, type CustomPlugin } from "svgo";

export const VIEWBOX = "0 0 18 18";
const BLACK = new Set(["black", "#000", "#000000"]);
const FORBIDDEN = new Set(["script", "foreignObject", "iframe", "object", "embed", "image"]);
const ROOT_DROP = ["width", "height", "x", "y", "xmlns:xlink", "version", "style", "class", "id", "xml:space", "enable-background"];

export type Normalized = {
  /** phần thân bên trong <svg> */
  body: string;
  viewBox?: string;
  /** màu khác đen (giữ nguyên) */
  colors: string[];
  /** lỗi an toàn đã tự sửa */
  problems: string[];
};

// Plugin chạy TRƯỚC preset-default: đổi màu đen thành currentColor (SVGO sẽ xoá
// fill="#000" vì là giá trị mặc định), lớp phụ duo dùng biến --hi-c2, kiểm tra an toàn.
function normalizePlugin(info: { viewBox?: string; colors: Set<string>; problems: string[] }): CustomPlugin {
  return {
    name: "healingNormalize",
    fn: () => ({
      element: {
        enter(node, parent) {
          if (FORBIDDEN.has(node.name)) {
            info.problems.push(`Có thẻ <${node.name}> không được phép, đã bỏ`);
            parent.children = parent.children.filter((c) => c !== node);
            return;
          }
          for (const [k, v] of Object.entries(node.attributes)) {
            if (/^on/i.test(k) || /^\s*javascript:/i.test(v)) {
              delete node.attributes[k];
              info.problems.push(`Thuộc tính "${k}" không được phép, đã bỏ`);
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

/** Tối ưu và chuẩn hoá SVG. Ném lỗi nếu không đọc được. */
export function normalizeSvg(source: string, name: string): Normalized {
  const info = { viewBox: undefined as string | undefined, colors: new Set<string>(), problems: [] as string[] };
  const { data } = optimize(source, {
    multipass: true,
    plugins: [
      normalizePlugin(info),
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
  const body = data.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return { body, viewBox: info.viewBox, colors: [...info.colors], problems: info.problems };
}
