// <healing-icon name="heart" variant="fill" size="32" color="tomato"></healing-icon>
// Renders into a shadow root; the icon inherits `color` from the page unless set.
import { getIcon, onRegister } from './registry.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CSS = ':host{display:inline-flex;vertical-align:middle;line-height:0}:host([hidden]){display:none}svg{display:block}';

const recolor = (a, c) => ({
  ...(a.fill !== 'none' ? { fill: c } : null),
  ...(a.stroke && a.stroke !== 'none' ? { stroke: c } : null),
});

/**
 * `absolute-stroke-width` keeps the stroke `stroke-width` px wide at any size
 * (the viewBox is scaled to `size`, so the width is converted to viewBox units).
 */
const resolveStrokeWidth = (strokeWidth, absolute, size, viewBoxWidth) => {
  if (strokeWidth == null) return undefined;
  const px = Number(size);
  return absolute && px > 0 && viewBoxWidth > 0 ? (Number(strokeWidth) * viewBoxWidth) / px : strokeWidth;
};

const setAttrs = (el, attrs) => {
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
};

// o = { secondary, strokeWidth }: overrides applied to every node.
const build = (n, o) => {
  if (typeof n === 'string') return document.createTextNode(n);
  const [tag, attrs, children] = n;
  const el = document.createElementNS(SVG_NS, tag);
  setAttrs(el, {
    ...attrs,
    ...(o.secondary && attrs['data-color'] === 'color-2' ? recolor(attrs, o.secondary) : null),
    ...(o.strokeWidth != null && attrs['stroke-width'] != null ? { 'stroke-width': o.strokeWidth } : null),
  });
  children.forEach((c) => el.append(build(c, o)));
  return el;
};

// Lets the module load during server rendering, where HTMLElement doesn't exist.
const Base = globalThis.HTMLElement ?? class {};

export class HealingIcon extends Base {
  static observedAttributes = [
    'name',
    'variant',
    'size',
    'color',
    'secondary-color',
    'stroke-width',
    'absolute-stroke-width',
    'label',
  ];

  #style;
  #off;

  constructor() {
    super();
    this.#style = document.createElement('style');
    this.#style.textContent = CSS;
    this.attachShadow({ mode: 'open' }).append(this.#style);
  }

  get name() {
    return this.getAttribute('name') ?? '';
  }
  set name(v) {
    this.setAttribute('name', v);
  }
  get variant() {
    return this.getAttribute('variant') || 'outline';
  }
  set variant(v) {
    this.setAttribute('variant', v);
  }

  connectedCallback() {
    // Called with (style, name) when an icon registers, or with nothing when a loader is set.
    this.#off = onRegister((style, name) => {
      if (style === undefined ? !this.shadowRoot.querySelector('svg') : style === this.variant && name === this.name) {
        this.#render();
      }
    });
    this.#render();
  }

  disconnectedCallback() {
    this.#off?.();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.#render();
  }

  #render() {
    const label = this.getAttribute('label');
    if (label) {
      this.setAttribute('role', 'img');
      this.setAttribute('aria-label', label);
      this.removeAttribute('aria-hidden');
    } else {
      this.setAttribute('aria-hidden', 'true');
      this.removeAttribute('role');
      this.removeAttribute('aria-label');
    }

    const icon = this.name ? getIcon(this.variant, this.name) : null;
    // Not loaded yet (a promise) or unknown: render nothing; registration triggers a re-render.
    if (!Array.isArray(icon)) {
      this.shadowRoot.replaceChildren(this.#style);
      return;
    }

    const [attrs, nodes] = icon;
    const size = this.getAttribute('size') ?? 24;
    const viewBoxWidth = Number(String(attrs.viewBox ?? '').split(/[\s,]+/)[2]) || 0;
    const sw = resolveStrokeWidth(
      this.getAttribute('stroke-width') ?? undefined,
      this.hasAttribute('absolute-stroke-width'),
      size,
      viewBoxWidth,
    );

    const svg = document.createElementNS(SVG_NS, 'svg');
    setAttrs(svg, {
      width: size,
      height: size,
      ...attrs,
      ...(sw != null && attrs['stroke-width'] != null ? { 'stroke-width': sw } : null),
      color: this.getAttribute('color'),
      part: 'svg',
    });
    const o = { secondary: this.getAttribute('secondary-color'), strokeWidth: sw };
    nodes.forEach((n) => svg.append(build(n, o)));
    this.shadowRoot.replaceChildren(this.#style, svg);
  }
}
