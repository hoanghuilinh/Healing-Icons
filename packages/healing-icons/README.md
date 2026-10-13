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

- [Install](#install) · [React](#react) · [Vue 3](#vue-3) · [Plain SVG](#plain-svg) · [Changelog](./CHANGELOG.md) · [License](#license)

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

Props: all SVG props, plus `size` (default `24`), `color`, `secondaryColor`, `title`.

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

Styles: `healing-icons/vue/outline`, `healing-icons/vue/outline-duo`, `healing-icons/vue/fill`, `healing-icons/vue/glyph-duo`. Duo icons accept `secondary-color`. Other attributes (`class`, `style`, `@click`, `aria-*`) are passed to the `<svg>`.

## Plain SVG

```js
import heartUrl from "healing-icons/svg/outline/heart.svg";
```

`healing-icons/icons.json` lists every icon with its category, available styles and search tags.

## License

[MIT](./LICENSE) © Hoang Huy Linh. Free for personal and commercial use.
