// Stand-in for react-native-svg in the tests: each component renders a <rn-…> custom element,
// so react-dom/server prints the props it received as attributes.
import { createElement as h, forwardRef } from 'react';

const stub = (tag) => {
  const C = forwardRef(({ children, ...props }, ref) =>
    h(`rn-${tag}`, { ref, ...Object.fromEntries(Object.entries(props).map(([k, v]) => [k, String(v)])) }, children),
  );
  C.displayName = tag;
  return C;
};

export default stub('svg');
export const Circle = stub('circle');
export const ClipPath = stub('clippath');
export const Defs = stub('defs');
export const Ellipse = stub('ellipse');
export const G = stub('g');
export const Line = stub('line');
export const LinearGradient = stub('lineargradient');
export const Mask = stub('mask');
export const Path = stub('path');
export const Polygon = stub('polygon');
export const Polyline = stub('polyline');
export const RadialGradient = stub('radialgradient');
export const Rect = stub('rect');
export const Stop = stub('stop');
