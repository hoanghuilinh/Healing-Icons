import type { Component, Snippet } from 'svelte';
import type { IconProps } from './types.js';
import type { IconName, IconStyle } from './names.js';

export interface DynamicIconProps extends IconProps {
  /** Icon name, e.g. "arrow-left". */
  name: IconName;
  /** Style to load. Default: "outline". */
  variant?: IconStyle;
  /** Rendered while the icon loads, or when the name is unknown. Default: nothing. */
  fallback?: Snippet;
}

/** Loads one icon on demand. Prefer static imports when the icon is known at build time. */
export declare const DynamicIcon: Component<DynamicIconProps>;

export type { IconName, IconStyle };
