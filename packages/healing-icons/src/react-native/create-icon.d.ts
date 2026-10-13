import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import type Svg from 'react-native-svg';
import type { SvgProps } from 'react-native-svg';

export interface IconProps extends Omit<SvgProps, 'color' | 'strokeWidth'> {
  /** Width and height. Default: 24 */
  size?: number;
  /** Icon color. Default: "black" (React Native has no inherited text color). */
  color?: string;
  /** Color for the secondary layer of duo icons (defaults to the main color). */
  secondaryColor?: string;
  /** Stroke width for stroked icons (outline styles), in viewBox units unless `absoluteStrokeWidth`. */
  strokeWidth?: number;
  /** Keep `strokeWidth` in pixels regardless of `size`. */
  absoluteStrokeWidth?: boolean;
  /** Accessibility label. When omitted the icon is hidden from screen readers. */
  title?: string;
}

export type Icon = ForwardRefExoticComponent<IconProps & RefAttributes<Svg>>;

export declare const createIcon: (displayName: string, attrs: object, nodes: unknown[]) => Icon;
