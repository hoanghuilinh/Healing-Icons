// <DynamicIcon name="heart" variant="fill" />: loads one icon on demand, for names that
// come from data (CMS, config). Prefer static imports when the icon is known: they are smaller.
import { defineComponent, h, shallowRef, watch } from 'vue';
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

export const DynamicIcon = defineComponent({
  name: 'DynamicIcon',
  // Attributes are passed to the loaded icon explicitly.
  inheritAttrs: false,
  props: {
    name: { type: String, required: true },
    variant: { type: String, default: 'outline' },
  },
  setup(props, { attrs, slots }) {
    const icon = shallowRef(null); // { key, Icon }
    watch(
      () => `${props.variant}/${props.name}`,
      (key) => {
        load(props.variant, props.name).then((Icon) => {
          if (Icon && `${props.variant}/${props.name}` === key) icon.value = { key, Icon };
        });
      },
      { immediate: true },
    );
    return () =>
      icon.value?.key === `${props.variant}/${props.name}`
        ? h(icon.value.Icon, attrs, slots)
        : (slots.fallback?.() ?? null);
  },
});
