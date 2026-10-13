import type { DefineComponent } from 'vue';
import type { IconProps } from './create-icon.js';
import type { IconName, IconStyle } from '../names.js';

export interface DynamicIconProps extends IconProps {
  /** Icon name, e.g. "arrow-left". */
  name: IconName;
  /** Style to load. Default: "outline". */
  variant?: IconStyle;
}

/** Loads one icon on demand (use the `fallback` slot while loading). Prefer static imports when the icon is known. */
export declare const DynamicIcon: DefineComponent<DynamicIconProps>;

export type { IconName, IconStyle };
