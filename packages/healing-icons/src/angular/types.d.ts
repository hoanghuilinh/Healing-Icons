import type { IconData } from './healing-icon.js';

/** An icon from `@healing-icons/angular/<style>`, passed to `<healing-icon [icon]>`. */
export type Icon = IconData;

/** Inputs of `<healing-icon>` and `<healing-dynamic-icon>`. */
export interface IconProps {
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
}
