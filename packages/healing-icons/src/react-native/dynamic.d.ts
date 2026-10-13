import type { ForwardRefExoticComponent, ReactNode, RefAttributes } from 'react';
import type Svg from 'react-native-svg';
import type { IconProps } from './create-icon.js';
import type { IconName, IconStyle } from './names.js';

export interface DynamicIconProps extends IconProps {
  /** Icon name, e.g. "arrow-left". */
  name: IconName;
  /** Style to load. Default: "outline". */
  variant?: IconStyle;
  /** Rendered while the icon loads, or when the name is unknown. Default: nothing. */
  fallback?: ReactNode;
}

/** Loads one icon on demand. Prefer static imports when the icon is known at build time. */
export declare const DynamicIcon: ForwardRefExoticComponent<DynamicIconProps & RefAttributes<Svg>>;

export type { IconName, IconStyle };
