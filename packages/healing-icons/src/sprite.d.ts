/** Turns one icon's SVG markup (as shipped in healing-icons/svg) into a `<symbol id={id}>`. */
export declare function toSymbol(id: string, svg: string): string;

/** Builds a sprite (`<svg>` of `<symbol>`s) from [id, svg] pairs. */
export declare function createSprite(entries: ReadonlyArray<readonly [id: string, svg: string]>): string;
