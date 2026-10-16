// Helpers to customize an icon's SVG markup and export it (SVG, PNG, data URI, CSS).
// Icon SVGs come from the build: root <svg xmlns viewBox fill>, single-color icons use
// currentColor, the secondary layer of duo icons is marked data-color="color-2".

export type Customization = {
  /** Main color; empty keeps currentColor. */
  color?: string;
  /** Duo icons: color of the data-color="color-2" layer. */
  secondaryColor?: string;
  /** Replaces existing stroke-width values (outline icons). */
  strokeWidth?: number;
  /** Adds width/height (px). */
  size?: number;
};

export const hasStroke = (svg: string) => /stroke-width="/.test(svg);
export const isDuo = (svg: string) => svg.includes('data-color="color-2"');

const recolorTag = (tag: string, color: string) =>
  tag.replace(/\s(fill|stroke)="(?!none")[^"]*"/g, (_, attr: string) => ` ${attr}="${color}"`);

export function customizeSvg(svg: string, c: Customization) {
  let out = svg;
  if (c.secondaryColor) {
    // Color-2 elements first, so the main color below doesn't overwrite them.
    out = out.replace(/<[a-z]+[^>]*data-color="color-2"[^>]*>/g, (tag) => recolorTag(tag, c.secondaryColor!));
  }
  if (c.color) out = out.replace(/currentColor/g, c.color);
  if (c.strokeWidth != null) out = out.replace(/stroke-width="[^"]*"/g, `stroke-width="${c.strokeWidth}"`);
  if (c.size) out = out.replace(/^<svg /, `<svg width="${c.size}" height="${c.size}" `);
  return out;
}

/** Compact, readable data URI (only the characters that must be escaped are). */
export const svgDataUri = (svg: string) =>
  `data:image/svg+xml,${svg
    .replace(/"/g, "'")
    .replace(/%/g, "%25")
    .replace(/#/g, "%23")
    .replace(/</g, "%3C")
    .replace(/>/g, "%3E")
    .replace(/\s+/g, " ")}`;

/** CSS for use as a mask, so the icon takes the element's text color. */
export const cssMask = (svg: string) =>
  `.icon {\n  width: 24px;\n  height: 24px;\n  background-color: currentColor;\n  mask: url("${svgDataUri(svg)}") center / contain no-repeat;\n}`;

/** Renders the SVG to a PNG blob of `size`×`size` px. */
export async function svgToPng(svg: string, size: number): Promise<Blob> {
  const sized = customizeSvg(svg.replace(/\s(width|height)="[^"]*"/g, ""), { size });
  const url = URL.createObjectURL(new Blob([sized], { type: "image/svg+xml" }));
  try {
    const img = new Image(size, size);
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
    canvas.getContext("2d")!.drawImage(img, 0, 0, size, size);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

// --- Badges ("modifiers"): a small sign in the bottom-right corner, cut out of the icon ---

export const BADGES = ["plus", "minus", "check", "x", "dot", "slash"] as const;
export type Badge = (typeof BADGES)[number];

// Drawn on the 18×18 grid the icons use (scaled for other viewBoxes): a circle of radius 5 around
// (14, 14) is cut out of the icon and the sign is drawn inside it. "slash" crosses the whole icon.
const BADGE_SIGN: Record<Badge, string> = {
  plus: '<path d="M14 11.25v5.5M11.25 14h5.5"/>',
  minus: '<path d="M11.25 14h5.5"/>',
  check: '<path d="m11.25 14.1 1.9 1.9 3.6-3.85"/>',
  x: '<path d="m11.9 11.9 4.2 4.2m0-4.2-4.2 4.2"/>',
  dot: '<circle cx="14" cy="14" r="2.75" fill="currentColor" stroke="none"/>',
  slash: '<path d="M2.5 2.5l13 13"/>',
};

/**
 * Adds a badge to an icon's SVG, as one self-contained SVG: the icon is masked so the badge
 * doesn't overlap it. `id` keeps the mask id unique when several icons share a page.
 */
export function addBadge(svg: string, badge: Badge, id: string) {
  const match = svg.match(/^<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/);
  const viewBox = match?.[1].match(/viewBox="([^"]+)"/)?.[1].split(/[\s,]+/).map(Number);
  if (!match || !viewBox || viewBox.length !== 4) return svg;
  const [x, y, w, h] = viewBox;
  const grid = `translate(${x} ${y}) scale(${w / 18} ${h / 18})`;
  const maskId = `${id}-badge`;
  const cut =
    badge === "slash"
      ? // style, not an attribute: the stroke-width customization must not resize the cut-out
        '<path d="M2.5 2.5l13 13" stroke="black" stroke-linecap="round" style="stroke-width:4.5"/>'
      : '<circle cx="14" cy="14" r="5" fill="black"/>';
  return (
    `<svg${match[1]}>` +
    `<mask id="${maskId}" maskUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}">` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="white"/><g transform="${grid}">${cut}</g></mask>` +
    `<g mask="url(#${maskId})">${match[2]}</g>` +
    `<g transform="${grid}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${BADGE_SIGN[badge]}</g>` +
    `</svg>`
  );
}

// --- Geometry (web app editor): padding, rotation and flips, baked into the SVG ---

export type Geometry = {
  /** Output size in px; padding is measured against it. */
  size: number;
  /** Empty space on each side, in px of `size`. */
  padding?: number;
  /** Degrees, clockwise. */
  rotate?: number;
  flipX?: boolean;
  flipY?: boolean;
};

const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Sets width/height to `size` and applies padding (by growing the viewBox), rotation and flips
 * (one transform around the center). Markup without a viewBox only gets the size.
 */
export function transformSvg(svg: string, { size, padding = 0, rotate = 0, flipX, flipY }: Geometry) {
  const match = svg.match(/^<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/);
  const box = match?.[1].match(/viewBox="([^"]+)"/)?.[1].split(/[\s,]+/).map(Number);
  if (!match || !box || box.length !== 4) return customizeSvg(svg, { size });
  let [x, y, w, h] = box;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const inner = Math.max(size - 2 * padding, 1);
  const pad = padding > 0 ? (padding * w) / inner : 0;
  const ops = [
    rotate % 360 ? `rotate(${round(rotate)} ${round(cx)} ${round(cy)})` : "",
    flipX || flipY ? `translate(${flipX ? round(2 * cx) : 0} ${flipY ? round(2 * cy) : 0}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1})` : "",
  ].filter(Boolean);
  if (pad) [x, y, w, h] = [x - pad, y - pad, w + 2 * pad, h + 2 * pad];
  const attrs = match[1]
    .replace(/\s(width|height)="[^"]*"/g, "")
    .replace(/viewBox="[^"]*"/, `viewBox="${[x, y, w, h].map(round).join(" ")}"`);
  const body = ops.length ? `<g transform="${ops.join(" ")}">${match[2]}</g>` : match[2];
  return `<svg width="${size}" height="${size}"${attrs}>${body}</svg>`;
}

/** SVG markup as JSX: camelCase attributes (data-* and aria-* stay), class -> className. */
export const svgToJsx = (svg: string) =>
  svg
    .replace(/\sclass="/g, ' className="')
    .replace(/\s(?!data-|aria-)([a-z]+(?:-[a-z]+)+)(?==")/g, (_, attr: string) => ` ${attr.replace(/-([a-z])/g, (_m, c: string) => c.toUpperCase())}`)
    .replace(/\sxlink:href=/g, " href=")
    .replace(/\sxmlns:xlink="[^"]*"/g, "");
