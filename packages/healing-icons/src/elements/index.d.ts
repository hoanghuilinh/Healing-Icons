import type { IconName, IconStyle } from './names.js';

/** Icon data as stored in the icon modules: [svg attributes, child nodes]. */
export type IconData = [attrs: Record<string, string>, nodes: unknown[]];

/**
 * `<healing-icon>`. Attributes: `name`, `variant` (default "outline"), `size` (default 24), `color`,
 * `secondary-color`, `stroke-width`, `absolute-stroke-width`, `label` (accessible name; without it the
 * icon is aria-hidden). The inner `<svg>` is exposed as `::part(svg)`.
 */
export declare class HealingIcon extends HTMLElement {
  name: IconName | (string & {});
  variant: IconStyle | (string & {});
}

/** Registers icon data so `<healing-icon variant={style} name={name}>` can render it. Icon modules call this on import. */
export declare const register: (style: string, name: string, icon: IconData) => void;

export type { IconName, IconStyle };

declare global {
  interface HTMLElementTagNameMap {
    'healing-icon': HealingIcon;
  }
}
