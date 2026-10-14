import { h, inject } from 'vue';

// App-wide defaults: app.use(createHealingIcons({ size: 20 })). Props on an icon still win.
const DEFAULTS = Symbol.for('healing-icons:defaults');
const NO_DEFAULTS = {};

export const createHealingIcons = (defaults = {}) => ({
  install(app) {
    app.provide(DEFAULTS, defaults);
  },
});

const recolor = (a, c) => ({
  ...(a.fill !== 'none' ? { fill: c } : null),
  ...(a.stroke && a.stroke !== 'none' ? { stroke: c } : null),
});

// o = { secondary, strokeWidth }: per-render overrides applied to every node.
const render = (n, o) =>
  typeof n === 'string'
    ? n
    : h(
        n[0],
        {
          ...n[1],
          ...(o.secondary && n[1]['data-color'] === 'color-2' ? recolor(n[1], o.secondary) : null),
          ...(o.strokeWidth != null && n[1]['stroke-width'] != null ? { 'stroke-width': o.strokeWidth } : null),
        },
        n[2].map((c) => render(c, o)),
      );

const resolveStrokeWidth = (strokeWidth, absolute, size, viewBoxWidth) => {
  if (strokeWidth == null) return undefined;
  const px = Number(size);
  return absolute && px > 0 && viewBoxWidth > 0 ? (Number(strokeWidth) * viewBoxWidth) / px : strokeWidth;
};

export const createIcon = (displayName, attrs, nodes) => {
  const viewBoxWidth = Number(String(attrs.viewBox ?? '').split(/[\s,]+/)[2]) || 0;
  // Functional component; attributes that aren't props (class, style, listeners, aria-*) fall through to <svg>.
  const Icon = (props, { slots }) => {
    const d = inject(DEFAULTS, NO_DEFAULTS);
    const size = props.size ?? d.size ?? 24;
    const color = props.color ?? d.color;
    const secondaryColor = props.secondaryColor ?? d.secondaryColor;
    const sw = resolveStrokeWidth(props.strokeWidth ?? d.strokeWidth, props.absoluteStrokeWidth ?? d.absoluteStrokeWidth, size, viewBoxWidth);
    return h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        width: size,
        height: size,
        ...attrs,
        ...(sw != null && attrs['stroke-width'] != null ? { 'stroke-width': sw } : null),
        ...(color ? { color } : null),
        ...(props.title ? { role: 'img' } : { 'aria-hidden': 'true' }),
      },
      [
        ...(props.title ? [h('title', null, props.title)] : []),
        ...nodes.map((n) => render(n, { secondary: secondaryColor, strokeWidth: sw })),
        ...(slots.default?.() ?? []),
      ],
    );
  };
  Icon.displayName = displayName;
  Icon.props = {
    size: [Number, String],
    color: String,
    secondaryColor: String,
    strokeWidth: [Number, String],
    // undefined when absent (not false), so an app-wide default can apply
    absoluteStrokeWidth: { type: Boolean, default: undefined },
    title: String,
  };
  return Icon;
};
