import type { FunctionalComponent, Plugin } from 'vue';
import type { IconStyle } from './names.js';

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

export type Icon = FunctionalComponent<IconProps>;

export declare const createIcon: (displayName: string, attrs: object, nodes: unknown[]) => Icon;

export type IconDefaults = Pick<IconProps, 'size' | 'color' | 'secondaryColor' | 'strokeWidth' | 'absoluteStrokeWidth'> & {
  /** Default style for <DynamicIcon>. Default: "outline". */
  variant?: IconStyle;
};

/** App-wide icon defaults: `app.use(createHealingIcons({ size: 20, strokeWidth: 1.75 }))`. Props on an icon still win. */
export declare const createHealingIcons: (defaults?: IconDefaults) => Plugin;
