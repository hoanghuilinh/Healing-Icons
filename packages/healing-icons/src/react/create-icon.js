import * as React from 'react';

const { createElement: h, forwardRef } = React;

// Defaults from <HealingIconsProvider> (provider.js). React Server Components have no context,
// so icons rendered there just use their own props.
export const IconContext = typeof React.createContext === 'function' ? React.createContext(null) : null;
const NO_DEFAULTS = {};

const recolor = (a, c) => ({
  ...(a.fill !== 'none' ? { fill: c } : null),
  ...(a.stroke && a.stroke !== 'none' ? { stroke: c } : null),
});

// o = { secondary, strokeWidth }: per-render overrides applied to every node.
const render = (n, i, o) =>
  typeof n === 'string'
    ? n
    : h(
        n[0],
        {
          key: i,
          ...n[1],
          ...(o.secondary && n[1]['data-color'] === 'color-2' ? recolor(n[1], o.secondary) : null),
          ...(o.strokeWidth != null && n[1].strokeWidth != null ? { strokeWidth: o.strokeWidth } : null),
        },
        ...n[2].map((c, j) => render(c, j, o)),
      );

/**
 * `absoluteStrokeWidth` keeps the stroke `strokeWidth` px wide at any size
 * (the viewBox is scaled to `size`, so the width is converted to viewBox units).
 */
export const resolveStrokeWidth = (strokeWidth, absolute, size, viewBoxWidth) => {
  if (strokeWidth == null) return undefined;
  const px = Number(size);
  return absolute && px > 0 && viewBoxWidth > 0 ? (Number(strokeWidth) * viewBoxWidth) / px : strokeWidth;
};

export const createIcon = (displayName, attrs, nodes) => {
  const viewBoxWidth = Number(String(attrs.viewBox ?? '').split(/[\s,]+/)[2]) || 0;
  const Icon = forwardRef(
    (props, ref) => {
      // `variant` is a provider default for <DynamicIcon>, not an SVG attribute.
      const { variant: _variant, ...defaults } = (IconContext && React.useContext(IconContext)) || NO_DEFAULTS;
      const { size = 24, color, secondaryColor, strokeWidth, absoluteStrokeWidth, title, children, ...rest } = { ...defaults, ...props };
      const sw = resolveStrokeWidth(strokeWidth, absoluteStrokeWidth, size, viewBoxWidth);
      return h(
        'svg',
        {
          ref,
          xmlns: 'http://www.w3.org/2000/svg',
          width: size,
          height: size,
          ...attrs,
          ...(sw != null && attrs.strokeWidth != null ? { strokeWidth: sw } : null),
          ...(color ? { color } : null),
          ...(title ? { role: 'img' } : { 'aria-hidden': true }),
          ...rest,
        },
        title ? h('title', null, title) : null,
        ...nodes.map((n, i) => render(n, i, { secondary: secondaryColor, strokeWidth: sw })),
        children,
      );
    },
  );
  Icon.displayName = displayName;
  return Icon;
};
