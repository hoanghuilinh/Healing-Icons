// Checks and safe automatic fixes for SVGs uploaded in the admin, so new icons match the library.
// Pure string functions: runs in the browser (live feedback) and on the server.
//
// The library's conventions: 18×18 viewBox, single-color icons drawn in black/currentColor,
// outline styles stroked at 1.5, duo styles mark their secondary layer with data-color="color-2".

export type LintResult = {
  /** The SVG after the automatic fixes. */
  svg: string;
  /** What the automatic fixes changed (Vietnamese, for the admin). */
  fixed: string[];
  /** Problems worth a look, but not blocking. */
  warnings: string[];
  /** Blocking problems. */
  errors: string[];
};

const GRID = 18;
const OUTLINE_STROKE = 1.5;
const EDITOR_NS = /\s(xmlns:)?(inkscape|sodipodi|sketch|figma|serif|xlink:href=""|data-name)(:[\w-]+)?="[^"]*"/g;

const colorValues = (svg: string) =>
  new Set(
    [...svg.matchAll(/\s(?:fill|stroke|stop-color)="([^"]+)"/g)]
      .map((m) => m[1].toLowerCase())
      .filter((c) => c !== "none" && c !== "currentcolor" && !c.startsWith("url(")),
  );

export function lintSvg(input: string, style: string): LintResult {
  const fixed: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  let svg = input.trim();

  // --- automatic fixes -----------------------------------------------------
  const before = svg.length;
  svg = svg
    .replace(/<\?xml[^>]*\?>/g, "")
    .replace(/<!DOCTYPE[^>]*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(title|desc|metadata)[\s\S]*?<\/\1>/gi, "")
    .replace(/<sodipodi:namedview[\s\S]*?(\/>|<\/sodipodi:namedview>)/gi, "")
    .replace(EDITOR_NS, "")
    .trim();
  if (svg.length !== before) fixed.push("Bỏ metadata, comment và thuộc tính của phần mềm vẽ");

  const root = svg.match(/^<svg\b[^>]*>/)?.[0];
  if (!root) return { svg, fixed, warnings, errors: ["Không phải file SVG hợp lệ"] };

  // width/height on the root: the build sizes icons itself
  const rootNoSize = root.replace(/\s(width|height)="[^"]*"/g, "");
  if (rootNoSize !== root) {
    svg = svg.replace(root, rootNoSize);
    fixed.push("Bỏ width/height ở thẻ <svg> (kích thước do viewBox quyết định)");
  }

  // Single-color, non-duo icons: black -> currentColor so they recolor with CSS.
  const duo = style.endsWith("-duo");
  const colors = colorValues(svg);
  const blacks = ["#000", "#000000", "black", "#000000ff"];
  if (!duo && colors.size > 0 && [...colors].every((c) => blacks.includes(c))) {
    svg = svg.replace(/\s(fill|stroke|stop-color)="(#000|#000000|black|#000000ff)"/gi, (_, a: string) => ` ${a}="currentColor"`);
    fixed.push("Đổi màu đen thành currentColor để icon đổi màu theo CSS");
  }

  // --- blocking checks -----------------------------------------------------
  if (/<image[\s>]/i.test(svg)) errors.push("Có ảnh raster (<image>): icon phải là hình vector");
  if (/<(script|foreignObject|iframe|object|embed)[\s>]/i.test(svg)) errors.push("Có thẻ không được phép (script, foreignObject…)");
  if (/\son[a-z]+\s*=/i.test(svg) || /javascript:/i.test(svg)) errors.push("Có mã chạy được (onclick, javascript:)");
  const viewBox = svg.match(/^<svg\b[^>]*\sviewBox="([^"]+)"/)?.[1];
  if (!viewBox) errors.push("Thiếu viewBox");

  // --- warnings --------------------------------------------------------------
  if (viewBox) {
    const [, , w, h] = viewBox.split(/[\s,]+/).map(Number);
    if (w !== h) warnings.push(`viewBox không vuông (${w}×${h})`);
    else if (w !== GRID) warnings.push(`viewBox ${w}×${h}, bộ icon dùng lưới ${GRID}×${GRID}`);
  }
  if (/<text[\s>]/i.test(svg)) warnings.push("Có chữ (<text>): nên chuyển chữ thành đường (outline) trước khi xuất");
  if (style.startsWith("outline")) {
    const widths = new Set([...svg.matchAll(/stroke-width="([^"]+)"/g)].map((m) => Number(m[1])));
    const off = [...widths].filter((w) => w !== OUTLINE_STROKE);
    if (off.length) warnings.push(`Độ dày nét ${off.join(", ")}; style outline dùng ${OUTLINE_STROKE}`);
    if (!widths.size && !/stroke=/.test(svg)) warnings.push("Không có nét (stroke) nào, style outline thường vẽ bằng nét");
  }
  if (duo && !svg.includes('data-color="color-2"')) {
    warnings.push('Style duo nhưng không có lớp phụ data-color="color-2" (màu phụ sẽ không đổi được)');
  }
  const colorsAfter = colorValues(svg);
  if (!duo && colorsAfter.size > 1) warnings.push(`Có ${colorsAfter.size} màu cố định; icon một màu nên dùng currentColor`);
  const kb = new TextEncoder().encode(svg).length / 1024;
  if (kb > 20) warnings.push(`File khá nặng (${kb.toFixed(0)} KB), có thể còn đường thừa`);

  return { svg, fixed, warnings, errors };
}
