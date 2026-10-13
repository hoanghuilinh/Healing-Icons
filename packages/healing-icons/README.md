# healing-icons

3,500+ SVG icons in 4 styles, with ready-to-use React and Vue components.

Browse and search all icons: https://healing-icons.vercel.app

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

MIT
