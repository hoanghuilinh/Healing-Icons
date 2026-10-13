// Source of the Angular runtime. Compiled to ../healing-icon.js (+ .d.ts) by scripts/compile-angular.mjs;
// run it after editing this file and commit both.
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  Renderer2,
} from '@angular/core';
import type { IconName, IconStyle } from './names.js';

export type { IconName, IconStyle };

/** Icon data from the icon modules: [svg attributes, child nodes]. */
export type IconData = readonly [attrs: Readonly<Record<string, string>>, nodes: readonly unknown[]];

type Node = string | readonly [tag: string, attrs: Readonly<Record<string, string>>, children: readonly Node[]];

interface RenderOptions {
  size: number | string;
  color?: string;
  secondaryColor?: string;
  strokeWidth?: number | string;
  absoluteStrokeWidth: boolean;
  title?: string;
}

const recolor = (a: Readonly<Record<string, string>>, c: string) => ({
  ...(a['fill'] !== 'none' ? { fill: c } : null),
  ...(a['stroke'] && a['stroke'] !== 'none' ? { stroke: c } : null),
});

/**
 * `absoluteStrokeWidth` keeps the stroke `strokeWidth` px wide at any size
 * (the viewBox is scaled to `size`, so the width is converted to viewBox units).
 */
const resolveStrokeWidth = (
  strokeWidth: number | string | undefined,
  absolute: boolean,
  size: number | string,
  viewBoxWidth: number,
) => {
  if (strokeWidth == null) return undefined;
  const px = Number(size);
  return absolute && px > 0 && viewBoxWidth > 0 ? (Number(strokeWidth) * viewBoxWidth) / px : strokeWidth;
};

// Builds the <svg> with Renderer2 so it also works in server rendering.
function renderIcon(r: Renderer2, host: HTMLElement, icon: IconData | null | undefined, o: RenderOptions) {
  for (const child of Array.from(host.childNodes)) r.removeChild(host, child);
  if (!icon) return;

  const [attrs, nodes] = icon;
  const viewBoxWidth = Number(String(attrs['viewBox'] ?? '').split(/[\s,]+/)[2]) || 0;
  const sw = resolveStrokeWidth(o.strokeWidth, o.absoluteStrokeWidth, o.size, viewBoxWidth);

  const set = (el: unknown, a: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(a)) if (v != null) r.setAttribute(el, k, String(v));
  };
  const build = (n: Node): unknown => {
    if (typeof n === 'string') return r.createText(n);
    const [tag, a, children] = n;
    const el = r.createElement(tag, 'svg');
    set(el, {
      ...a,
      ...(o.secondaryColor && a['data-color'] === 'color-2' ? recolor(a, o.secondaryColor) : null),
      ...(sw != null && a['stroke-width'] != null ? { 'stroke-width': sw } : null),
    });
    for (const c of children) r.appendChild(el, build(c));
    return el;
  };

  const svg = r.createElement('svg', 'svg');
  set(svg, {
    xmlns: 'http://www.w3.org/2000/svg',
    width: o.size,
    height: o.size,
    ...attrs,
    ...(sw != null && attrs['stroke-width'] != null ? { 'stroke-width': sw } : null),
    color: o.color,
    ...(o.title ? { role: 'img' } : { 'aria-hidden': 'true' }),
  });
  if (o.title) {
    const title = r.createElement('title', 'svg');
    r.appendChild(title, r.createText(o.title));
    r.appendChild(svg, title);
  }
  for (const n of nodes as readonly Node[]) r.appendChild(svg, build(n));
  r.appendChild(host, svg);
}

/** Inputs shared by both components. */
@Directive()
abstract class IconBase implements OnChanges {
  /** Width and height. Default: 24 */
  @Input() size: number | string = 24;
  /** Icon color. Single-color icons use currentColor, so they also follow the CSS text color. */
  @Input() color?: string;
  /** Color for the secondary layer of duo icons (defaults to the main color). */
  @Input() secondaryColor?: string;
  /** Stroke width for stroked icons (outline styles), in viewBox units unless `absoluteStrokeWidth`. */
  @Input() strokeWidth?: number | string;
  /** Keep `strokeWidth` in pixels regardless of `size`. */
  @Input({ transform: booleanAttribute }) absoluteStrokeWidth = false;
  /** Accessible title. When omitted the icon is aria-hidden. */
  @Input() title?: string;

  protected readonly host: HTMLElement = inject(ElementRef).nativeElement;
  protected readonly renderer = inject(Renderer2);

  abstract ngOnChanges(): void;

  protected draw(icon: IconData | null | undefined) {
    renderIcon(this.renderer, this.host, icon, this);
  }
}

// The <svg> is created by hand, so Angular's hydration must leave it alone.
const HOST = { style: 'display:inline-flex;vertical-align:middle;line-height:0', ngSkipHydration: 'true' };

/**
 * `<healing-icon [icon]="HeartIcon" />`, with icons imported from `@healing-icons/angular/<style>`.
 */
@Component({
  selector: 'healing-icon',
  template: '',
  host: HOST,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HealingIcon extends IconBase {
  /** The icon to show, e.g. `HeartIcon` from `@healing-icons/angular/outline`. */
  @Input({ required: true }) icon!: IconData;

  ngOnChanges() {
    this.draw(this.icon);
  }
}

type Loaders = Record<string, () => Promise<{ icons: Record<string, () => Promise<{ default: IconData }>> }>>;
let loaders: Loaders = {};

/** @internal Set by the `@healing-icons/angular/dynamic` entry. */
export const ɵsetIconLoaders = (value: Loaders) => {
  loaders = value;
};

const cache = new Map<string, Promise<IconData | null>>();

// Resolves to the icon, or null for an unknown style/name. The per-style name map
// is itself loaded lazily, so unused styles cost nothing.
const load = (variant: string, name: string) => {
  const key = `${variant}/${name}`;
  if (!cache.has(key)) {
    const styleMap = loaders[variant];
    cache.set(
      key,
      styleMap
        ? styleMap().then(({ icons }) => (icons[name] ? icons[name]().then((m) => m.default) : null))
        : Promise.resolve(null),
    );
  }
  return cache.get(key)!;
};

/**
 * `<healing-dynamic-icon name="heart" variant="fill" />`: loads one icon on demand, for names that
 * come from data (CMS, config). Prefer `<healing-icon [icon]>` when the icon is known: it is smaller.
 */
@Component({
  selector: 'healing-dynamic-icon',
  template: '',
  host: HOST,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DynamicIcon extends IconBase implements OnDestroy {
  /** Icon name, e.g. "arrow-left". */
  @Input({ required: true }) name!: IconName;
  /** Style to load. Default: "outline". */
  @Input() variant: IconStyle = 'outline';

  private loaded: { key: string; icon: IconData } | null = null;
  private alive = true;

  ngOnChanges() {
    const key = `${this.variant}/${this.name}`;
    if (this.loaded?.key === key) return this.draw(this.loaded.icon);
    this.draw(null);
    load(this.variant, this.name).then((icon) => {
      if (!icon || !this.alive || `${this.variant}/${this.name}` !== key) return;
      this.loaded = { key, icon };
      this.draw(icon);
    });
  }

  ngOnDestroy() {
    this.alive = false;
  }
}
