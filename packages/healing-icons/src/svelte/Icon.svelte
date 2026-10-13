<svelte:options namespace="svg" />

<script module>
  const recolor = (a, c) => ({
    ...(a.fill !== 'none' ? { fill: c } : null),
    ...(a.stroke && a.stroke !== 'none' ? { stroke: c } : null),
  });

  /**
   * `absoluteStrokeWidth` keeps the stroke `strokeWidth` px wide at any size
   * (the viewBox is scaled to `size`, so the width is converted to viewBox units).
   */
  const resolveStrokeWidth = (strokeWidth, absolute, size, viewBoxWidth) => {
    if (strokeWidth == null) return undefined;
    const px = Number(size);
    return absolute && px > 0 && viewBoxWidth > 0 ? (Number(strokeWidth) * viewBoxWidth) / px : strokeWidth;
  };
</script>

<script>
  // Shared by every icon: attrs + nodes ([tag, attrs, children] or text) come from the generated icon module.
  let {
    attrs,
    nodes,
    size = 24,
    color,
    secondaryColor,
    strokeWidth,
    absoluteStrokeWidth = false,
    title,
    children,
    ...rest
  } = $props();

  const viewBoxWidth = $derived(Number(String(attrs.viewBox ?? '').split(/[\s,]+/)[2]) || 0);
  const sw = $derived(resolveStrokeWidth(strokeWidth, absoluteStrokeWidth, size, viewBoxWidth));

  const nodeAttrs = (a) => ({
    ...a,
    ...(secondaryColor && a['data-color'] === 'color-2' ? recolor(a, secondaryColor) : null),
    ...(sw != null && a['stroke-width'] != null ? { 'stroke-width': sw } : null),
  });
</script>

{#snippet tree(list)}
  {#each list as n}
    {#if typeof n === 'string'}{n}{:else}<svelte:element this={n[0]} {...nodeAttrs(n[1])}>{@render tree(n[2])}</svelte:element>{/if}
  {/each}
{/snippet}

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  {...attrs}
  stroke-width={sw != null && attrs['stroke-width'] != null ? sw : attrs['stroke-width']}
  {color}
  role={title ? 'img' : undefined}
  aria-hidden={title ? undefined : 'true'}
  {...rest}
>
  {#if title}<title>{title}</title>{/if}
  {@render tree(nodes)}
  {@render children?.()}
</svg>
