<p align="center">
  <a href="https://healing-icons.vercel.app">
    <img src="https://healing-icons.vercel.app/logo.png" width="72" height="72" alt="Healing Icons logo">
  </a>
</p>

<h1 align="center">@healing-icons/svelte</h1>

<p align="center">3,500+ icons in 4 styles as Svelte 5 components. Tree-shakable, typed, MIT.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@healing-icons/svelte"><img src="https://img.shields.io/npm/v/@healing-icons/svelte?color=047857&label=npm" alt="npm version"></a>
  <img src="https://img.shields.io/npm/l/@healing-icons/svelte?color=047857" alt="MIT license">
  <img src="https://img.shields.io/badge/styles-outline%20%C2%B7%20outline--duo%20%C2%B7%20fill%20%C2%B7%20glyph--duo-10b981" alt="4 styles">
</p>

<p align="center"><a href="https://healing-icons.vercel.app"><b>Browse all icons →</b></a></p>

Also available for [React, Vue, Angular, React Native and Web Components](https://healing-icons.vercel.app/docs) ·
plain SVG files in [`healing-icons`](https://www.npmjs.com/package/healing-icons)

## Install

```bash
npm install @healing-icons/svelte
```

Requires Svelte 5.

## Usage

```svelte
<script>
  import HeartIcon from "@healing-icons/svelte/outline/HeartIcon";
  import HeartFill from "@healing-icons/svelte/fill/HeartIcon";
</script>

<HeartIcon />
<HeartFill size={32} color="tomato" title="Favorite" />
```

Every icon is its own `.svelte` file at `@healing-icons/svelte/<style>/<PascalName>Icon`, for the styles `outline`,
`outline-duo`, `fill` and `glyph-duo`. Importing single icons like this is the fastest option, in dev and in builds.

Named imports from a style also work, and are tree-shaken in production builds:

```js
import { HeartIcon, StarIcon } from "@healing-icons/svelte/fill";
```

> In Vite dev mode a named import makes the dev server process the whole style (3,500 files) once.
> Use single-icon imports if that start-up time bothers you.

## Props

| Prop | Default | |
| --- | --- | --- |
| `size` | `24` | Width and height (number or CSS length) |
| `color` | `currentColor` | Icon color; single-color icons follow the CSS text color |
| `secondaryColor` | `color` | Color of the secondary layer of duo icons |
| `strokeWidth` | icon's own | Stroke width of outline icons, in viewBox units (icons use an 18-unit grid) |
| `absoluteStrokeWidth` | `false` | Treat `strokeWidth` as pixels, the same at every `size` |
| `title` | | Accessible label; without it the icon is `aria-hidden` |

Other attributes (`class`, `style`, `onclick`, `aria-*`) are passed to the `<svg>`.

## Icon names from data

`IconName` is a union of every icon name. `DynamicIcon` loads one icon on demand when the name is only known at
runtime. Prefer static imports when you can: they are smaller.

```svelte
<script lang="ts">
  import { DynamicIcon } from "@healing-icons/svelte/dynamic";
  import type { IconName } from "@healing-icons/svelte";

  let { icon }: { icon: IconName } = $props();
</script>

<DynamicIcon name={icon} variant="fill">
  {#snippet fallback()}<span class="w-5"></span>{/snippet}
</DynamicIcon>
```

## Animations

```svelte
<script>
  import "@healing-icons/svelte/animations.css";
</script>

<LoaderIcon class="hi-spin" />   <!-- also hi-pulse, hi-beat, hi-fade, hi-bounce, hi-shake, hi-wiggle, hi-float -->
```

## Links

[Docs](https://healing-icons.vercel.app/docs) · [Changelog](https://unpkg.com/@healing-icons/svelte/CHANGELOG.md) ·
[All icons](https://healing-icons.vercel.app) · License: [MIT](https://unpkg.com/@healing-icons/svelte/LICENSE) © Hoang Huy Linh
