<p align="center">
  <a href="https://healing-icons.vercel.app">
    <img src="https://healing-icons.vercel.app/logo.png" width="72" height="72" alt="Healing Icons logo">
  </a>
</p>

<h1 align="center">@healing-icons/vue</h1>

<p align="center">3,500+ icons in 4 styles as Vue 3 components. Tree-shakable, typed, MIT.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@healing-icons/vue"><img src="https://img.shields.io/npm/v/@healing-icons/vue?color=047857&label=npm" alt="npm version"></a>
  <img src="https://img.shields.io/npm/l/@healing-icons/vue?color=047857" alt="MIT license">
  <img src="https://img.shields.io/badge/styles-outline%20%C2%B7%20outline--duo%20%C2%B7%20fill%20%C2%B7%20glyph--duo-10b981" alt="4 styles">
</p>

<p align="center"><a href="https://healing-icons.vercel.app"><b>Browse all icons →</b></a></p>

Also available: [`@healing-icons/react`](https://www.npmjs.com/package/@healing-icons/react) · plain SVG files in [`healing-icons`](https://www.npmjs.com/package/healing-icons)

## Install

```bash
npm install @healing-icons/vue
```

## Usage

```vue
<script setup>
import { HeartIcon } from "@healing-icons/vue";              // outline (default)
import { HeartIcon as HeartFill } from "@healing-icons/vue/fill";
</script>

<template>
  <HeartIcon />
  <HeartFill :size="32" color="tomato" title="Favorite" />
</template>
```

Styles: `@healing-icons/vue/outline`, `/outline-duo`, `/fill`, `/glyph-duo`. Every icon is exported as
`<PascalName>Icon` and is its own module, so bundlers only include the icons you import.

## Props

| Prop | Default | |
| --- | --- | --- |
| `size` | `24` | Width and height (number or CSS length) |
| `color` | `currentColor` | Icon color; single-color icons follow the CSS text color |
| `secondary-color` | `color` | Color of the secondary layer of duo icons |
| `stroke-width` | icon's own | Stroke width of outline icons, in viewBox units (icons use an 18-unit grid) |
| `absolute-stroke-width` | `false` | Treat `stroke-width` as pixels, the same at every `size` |
| `title` | | Accessible label; without it the icon is `aria-hidden` |

Other attributes (`class`, `style`, `@click`, `aria-*`) are passed to the `<svg>`.

## Defaults for the whole app

```js
import { createHealingIcons } from "@healing-icons/vue";

app.use(createHealingIcons({ size: 20, strokeWidth: 1.75, variant: "fill" }));   // variant: DynamicIcon's default style
```

Props on an icon still win.

## Animations

```vue
<script setup>
import "@healing-icons/vue/animations.css";
</script>

<template>
  <LoaderIcon class="hi-spin" />   <!-- also hi-pulse, hi-beat, hi-fade, hi-bounce, hi-shake, hi-wiggle, hi-float -->
</template>
```

## Import a single icon

```js
import HeartIcon from "@healing-icons/vue/outline/HeartIcon";
```

## Icon names from data

`IconName` is a union of every icon name. `DynamicIcon` loads one icon on demand when the name is only known at
runtime. Prefer static imports when you can: they are smaller.

```vue
<script setup lang="ts">
import { DynamicIcon } from "@healing-icons/vue/dynamic";
</script>

<template>
  <DynamicIcon :name="item.icon" variant="fill">
    <template #fallback><span class="w-5" /></template>
  </DynamicIcon>
</template>
```

## Links

[Changelog](https://unpkg.com/@healing-icons/vue/CHANGELOG.md) · [All icons](https://healing-icons.vercel.app) ·
License: [MIT](https://unpkg.com/@healing-icons/vue/LICENSE) © Hoang Huy Linh
