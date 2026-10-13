// SVG sprites: one file with a <symbol> per icon, used as <svg><use href="sprite.svg#heart"/></svg>.

const ROOT = /^<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/;

/** Turns one icon's SVG markup (as shipped in healing-icons/svg) into a <symbol id={id}>. */
export function toSymbol(id, svg) {
  const match = ROOT.exec(svg.trim());
  if (!match) throw new Error(`${id}: not an <svg> element`);
  const attrs = match[1].replace(/\s+xmlns(:\w+)?="[^"]*"/g, '');
  return `<symbol id="${id}"${attrs}>${match[2]}</symbol>`;
}

/** Builds a sprite from [id, svg] pairs. */
export function createSprite(entries) {
  return `<svg xmlns="http://www.w3.org/2000/svg">\n${entries.map(([id, svg]) => toSymbol(id, svg)).join('\n')}\n</svg>\n`;
}
