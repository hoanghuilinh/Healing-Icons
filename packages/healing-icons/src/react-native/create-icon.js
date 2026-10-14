import { createContext, createElement as h, forwardRef, useContext } from 'react';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Mask,
  Path,
  Polygon,
  Polyline,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const components = {
  circle: Circle,
  clipPath: ClipPath,
  defs: Defs,
  ellipse: Ellipse,
  g: G,
  line: Line,
  linearGradient: LinearGradient,
  mask: Mask,
  path: Path,
  polygon: Polygon,
  polyline: Polyline,
  radialGradient: RadialGradient,
  rect: Rect,
  stop: Stop,
};

// data-* attributes only mark layers (data-color="color-2"); react-native-svg has no use for them.
const clean = (a) => {
  const out = {};
  for (const k in a) if (!k.startsWith('data-')) out[k] = a[k];
  return out;
};

const recolor = (a, c) => ({
  ...(a.fill !== 'none' ? { fill: c } : null),
  ...(a.stroke && a.stroke !== 'none' ? { stroke: c } : null),
});

// o = { secondary, strokeWidth }: per-render overrides applied to every node.
const render = (n, i, o) => {
  const C = typeof n === 'string' ? null : components[n[0]];
  if (!C) return null;
  return h(
    C,
    {
      key: i,
      ...clean(n[1]),
      ...(o.secondary && n[1]['data-color'] === 'color-2' ? recolor(n[1], o.secondary) : null),
      ...(o.strokeWidth != null && n[1].strokeWidth != null ? { strokeWidth: o.strokeWidth } : null),
    },
    ...n[2].map((c, j) => render(c, j, o)),
  );
};

/**
 * `absoluteStrokeWidth` keeps the stroke `strokeWidth` px wide at any size
 * (the viewBox is scaled to `size`, so the width is converted to viewBox units).
 */
const resolveStrokeWidth = (strokeWidth, absolute, size, viewBoxWidth) => {
  if (strokeWidth == null) return undefined;
  const px = Number(size);
  return absolute && px > 0 && viewBoxWidth > 0 ? (Number(strokeWidth) * viewBoxWidth) / px : strokeWidth;
};

// Defaults from <HealingIconsProvider> (provider.js, shared with @healing-icons/react).
export const IconContext = createContext(null);
const NO_DEFAULTS = {};

export const createIcon = (displayName, attrs, nodes) => {
  const viewBoxWidth = Number(String(attrs.viewBox ?? '').split(/[\s,]+/)[2]) || 0;
  const Icon = forwardRef(
    // React Native has no inherited text color, so currentColor resolves to `color` (black by default).
    (props, ref) => {
      // `variant` is a provider default for <DynamicIcon>, not an SVG attribute.
      const { variant: _variant, ...defaults } = useContext(IconContext) || NO_DEFAULTS;
      const { size = 24, color = 'black', secondaryColor, strokeWidth, absoluteStrokeWidth, title, children, ...rest } = { ...defaults, ...props };
      const sw = resolveStrokeWidth(strokeWidth, absoluteStrokeWidth, size, viewBoxWidth);
      return h(
        Svg,
        {
          ref,
          width: size,
          height: size,
          ...clean(attrs),
          ...(sw != null && attrs.strokeWidth != null ? { strokeWidth: sw } : null),
          color,
          ...(title
            ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: title }
            : { accessible: false, importantForAccessibility: 'no-hide-descendants' }),
          ...rest,
        },
        ...nodes.map((n, i) => render(n, i, { secondary: secondaryColor, strokeWidth: sw })),
        children,
      );
    },
  );
  Icon.displayName = displayName;
  return Icon;
};
