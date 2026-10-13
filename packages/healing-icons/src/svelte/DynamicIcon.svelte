<script module>
  // <DynamicIcon name="heart" variant="fill" />: loads one icon on demand, for names that
  // come from data (CMS, config). Prefer static imports when the icon is known: they are smaller.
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
</script>

<script>
  let { name, variant = 'outline', fallback, ...rest } = $props();

  let loaded = $state(null); // { key, Icon }
  const key = $derived(`${variant}/${name}`);

  $effect(() => {
    const current = key;
    let alive = true;
    load(variant, name).then((Icon) => {
      if (alive && Icon) loaded = { key: current, Icon };
    });
    return () => {
      alive = false;
    };
  });
</script>

{#if loaded?.key === key}
  <loaded.Icon {...rest} />
{:else}
  {@render fallback?.()}
{/if}
