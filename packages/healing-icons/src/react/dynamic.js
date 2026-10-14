'use client';
// <DynamicIcon name="heart" variant="fill" />: loads one icon on demand, for names that
// come from data (CMS, config). Prefer static imports when the icon is known: they are smaller.
import { createElement as h, forwardRef, useContext, useEffect, useState } from 'react';
import { IconContext } from './create-icon.js';
import { imports } from './dynamic-imports.js';

const cache = new Map();

// Resolves to the component, or null for an unknown style/name. The per-style name map
// is itself loaded lazily, so unused styles cost nothing.
const load = (variant, name) => {
  const key = `${variant}/${name}`;
  if (!cache.has(key)) {
    const styleMap = imports[variant];
    cache.set(
      key,
      styleMap
        ? styleMap().then(({ icons }) => (icons[name] ? icons[name]().then((m) => m.default) : null))
        : Promise.resolve(null),
    );
  }
  return cache.get(key);
};

export const DynamicIcon = forwardRef(({ name, variant: variantProp, fallback = null, ...props }, ref) => {
  // The style comes from the prop, then <HealingIconsProvider variant>, then outline.
  const variant = variantProp ?? useContext(IconContext)?.variant ?? 'outline';
  const key = `${variant}/${name}`;
  const [loaded, setLoaded] = useState(null); // { key, Icon }

  useEffect(() => {
    let alive = true;
    load(variant, name).then((Icon) => alive && Icon && setLoaded({ key, Icon }));
    return () => {
      alive = false;
    };
  }, [key, name, variant]);

  return loaded?.key === key ? h(loaded.Icon, { ref, ...props }) : fallback;
});
DynamicIcon.displayName = 'DynamicIcon';
