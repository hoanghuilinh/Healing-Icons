import type { ReactNode } from 'react';
import type { IconProps } from './create-icon.js';
import type { IconStyle } from './names.js';

export type IconDefaults = Pick<IconProps, 'size' | 'color' | 'secondaryColor' | 'strokeWidth' | 'absoluteStrokeWidth'> & {
  /** Default style for <DynamicIcon>. Default: "outline". */
  variant?: IconStyle;
};

/**
 * Defaults for every icon inside, e.g. `<HealingIconsProvider size={20} strokeWidth={1.75}>`.
 * Props on an icon still win. Applies to icons rendered in client components
 * (React Server Components have no context).
 */
export declare function HealingIconsProvider(props: IconDefaults & { children?: ReactNode }): ReactNode;
