import type { Component, Snippet } from 'svelte';
import type { SVGAttributes } from 'svelte/elements';

export interface IconProps extends Omit<SVGAttributes<SVGSVGElement>, 'color'> {
  /** Width and height. Default: 24 */
  size?: number | string;
  /** Icon color. Single-color icons use currentColor, so they also follow the CSS text color. */
  color?: string;
  /** Color for the secondary layer of duo icons (defaults to the main color). */
  secondaryColor?: string;
  /** Stroke width for stroked icons (outline styles), in viewBox units unless `absoluteStrokeWidth`. */
  strokeWidth?: number | string;
  /** Keep `strokeWidth` in pixels regardless of `size`. */
  absoluteStrokeWidth?: boolean;
  /** Accessible title. When omitted the icon is aria-hidden. */
  title?: string;
  /** Extra SVG content rendered after the icon. */
  children?: Snippet;
}

export type Icon = Component<IconProps>;
