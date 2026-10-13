import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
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

export type Icon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;

export declare const createIcon: (displayName: string, attrs: object, nodes: unknown[]) => Icon;
