export const ICON_NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const MAX_SVG_BYTES = 200 * 1024;

/** "Arrow Left_v2.svg" -> "arrow-left-v2" */
export function toIconName(fileName: string) {
  return fileName
    .replace(/\.svg$/i, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Returns an error message, or null when the SVG looks safe to store. */
export function validateSvg(content: string): string | null {
  if (new TextEncoder().encode(content).length > MAX_SVG_BYTES) return "File quá lớn (tối đa 200KB)";
  if (!/<svg[\s>]/i.test(content)) return "Không phải file SVG hợp lệ";
  if (/<(script|foreignObject|iframe|object|embed)[\s>]/i.test(content)) return "SVG chứa thẻ không được phép (script, foreignObject...)";
  if (/\son[a-z]+\s*=/i.test(content)) return "SVG chứa thuộc tính sự kiện (onclick...) không được phép";
  if (/javascript:/i.test(content)) return "SVG chứa javascript: không được phép";
  if (!/viewBox\s*=/.test(content)) return "SVG thiếu viewBox";
  return null;
}
