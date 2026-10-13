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
