<p align="center">
  <a href="https://healing-icons.vercel.app">
    <img src="https://healing-icons.vercel.app/logo.png" width="72" height="72" alt="Healing Icons logo">
  </a>
</p>

<h1 align="center">Healing Icons</h1>

<p align="center">
  3,500+ SVG icons in 4 styles, with ready-to-use React and Vue components.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/healing-icons"><img src="https://img.shields.io/npm/v/healing-icons?color=047857&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/healing-icons"><img src="https://img.shields.io/npm/l/healing-icons?color=047857" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/styles-outline%20%C2%B7%20outline--duo%20%C2%B7%20fill%20%C2%B7%20glyph--duo-10b981" alt="4 styles">
</p>

<p align="center">
  <a href="https://healing-icons.vercel.app"><b>Browse all icons →</b></a>
</p>

- [Install](#install) · [React](#react) · [Vue 3](#vue-3) · [Plain SVG](#plain-svg) · [Changelog](https://unpkg.com/healing-icons/CHANGELOG.md) · [License](#license)

## Install

```bash
npm install healing-icons
```

## React

```jsx
import { HeartIcon } from "healing-icons";               // outline (default)
import { HeartIcon as HeartFill } from "healing-icons/fill";

<HeartIcon />                                   // 24px, inherits text color
<HeartIcon size={32} color="tomato" />
<HeartFill title="Favorite" />                  // accessible label (otherwise aria-hidden)
```

Styles: `healing-icons/outline`, `healing-icons/outline-duo`, `healing-icons/fill`, `healing-icons/glyph-duo`.

Duo icons have a secondary layer you can color separately:

```jsx
import { AirplayIcon } from "healing-icons/glyph-duo";

<AirplayIcon color="#0f766e" secondaryColor="#5eead4" />
```

Every icon is exported as `<PascalName>Icon` (`arrow-left` → `ArrowLeftIcon`; names starting with a digit become `Icon<Name>`). Each icon is its own module, so bundlers only include the icons you import.

### Props

All SVG props, plus:

| Prop | Default | |
| --- | --- | --- |
| `size` | `24` | Width and height (number or CSS length) |
| `color` | `currentColor` | Icon color; single-color icons follow the CSS text color |
| `secondaryColor` | `color` | Color of the secondary layer of duo icons |
| `strokeWidth` | icon's own | Stroke width of outline icons, in viewBox units (icons use an 18-unit grid) |
| `absoluteStrokeWidth` | `false` | Treat `strokeWidth` as pixels, the same at every `size` |
| `title` | | Accessible label; without it the icon is `aria-hidden` |

```jsx
<HeartIcon strokeWidth={2} />
<HeartIcon size={48} strokeWidth={1.5} absoluteStrokeWidth />   // 1.5px lines at 48px
```

### Import a single icon

Each icon is also available on its own path, which keeps dev servers fast in large apps:

```jsx
import HeartIcon from "healing-icons/outline/HeartIcon";
import HeartFill from "healing-icons/fill/HeartIcon";
```

### Icon names from data

`IconName` is a union of every icon name, and `DynamicIcon` loads one icon on demand when the name is only
known at runtime (from a CMS, a config file…). Prefer static imports when you can: they are smaller.

```tsx
import type { IconName } from "healing-icons";
import { DynamicIcon } from "healing-icons/dynamic";

const menu: { label: string; icon: IconName }[] = [{ label: "Home", icon: "house" }];

<DynamicIcon name={item.icon} variant="fill" size={20} fallback={<span className="w-5" />} />
```

## Vue 3

Same icons and props, imported from `healing-icons/vue`:

```vue
<script setup>
import { HeartIcon } from "healing-icons/vue";              // outline (default)
import { HeartIcon as HeartFill } from "healing-icons/vue/fill";
</script>

<template>
  <HeartIcon />
  <HeartFill :size="32" color="tomato" title="Favorite" />
</template>
```

Styles: `healing-icons/vue/outline`, `healing-icons/vue/outline-duo`, `healing-icons/vue/fill`, `healing-icons/vue/glyph-duo`. Props are the same as React (`secondary-color`, `stroke-width`, `absolute-stroke-width` in templates). Other attributes (`class`, `style`, `@click`, `aria-*`) are passed to the `<svg>`.

Single icons: `import HeartIcon from "healing-icons/vue/outline/HeartIcon"`. Dynamic names:

```vue
<script setup lang="ts">
import { DynamicIcon } from "healing-icons/vue/dynamic";
</script>

<template>
  <DynamicIcon :name="item.icon" variant="fill">
    <template #fallback><span class="w-5" /></template>
  </DynamicIcon>
</template>
```

## Plain SVG

```js
import heartUrl from "healing-icons/svg/outline/heart.svg";
```

`healing-icons/icons.json` lists every icon with its category, available styles and search tags.

## License

[MIT](https://unpkg.com/healing-icons/LICENSE) © Hoang Huy Linh. Free for personal and commercial use.
