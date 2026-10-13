<p align="center">
  <a href="https://healing-icons.vercel.app">
    <img src="https://healing-icons.vercel.app/logo.png" width="72" height="72" alt="Healing Icons logo">
  </a>
</p>

<h1 align="center">Healing Icons</h1>

<p align="center">3,500+ SVG icons in 4 styles, with React and Vue components. MIT.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/healing-icons"><img src="https://img.shields.io/npm/v/healing-icons?color=047857&label=npm" alt="npm version"></a>
  <img src="https://img.shields.io/npm/l/healing-icons?color=047857" alt="MIT license">
  <img src="https://img.shields.io/badge/styles-outline%20%C2%B7%20outline--duo%20%C2%B7%20fill%20%C2%B7%20glyph--duo-10b981" alt="4 styles">
</p>

<p align="center"><a href="https://healing-icons.vercel.app"><b>Browse all icons →</b></a></p>

## Packages

| Package | For |
| --- | --- |
| [`@healing-icons/react`](https://www.npmjs.com/package/@healing-icons/react) | React components |
| [`@healing-icons/vue`](https://www.npmjs.com/package/@healing-icons/vue) | Vue 3 components |
| `healing-icons` (this one) | Optimized SVG files, metadata and types, for any framework or tool |

> **Upgrading from 0.5?** The React and Vue components moved to their own packages in 0.6.0:
> `healing-icons` → `@healing-icons/react`, `healing-icons/vue` → `@healing-icons/vue`. Props and names are unchanged.

## Plain SVG

```bash
npm install healing-icons
```

```js
import heartUrl from "healing-icons/svg/outline/heart.svg";   // any bundler

<img src={heartUrl} alt="" />
```

Files live at `healing-icons/svg/<style>/<name>.svg` for the styles `outline`, `outline-duo`, `fill` and
`glyph-duo`. Single-color icons use `currentColor`, so inline SVG follows the CSS text color.

## Metadata and types

`healing-icons/icons.json` lists every icon with its component name, category, available styles and search tags.

```ts
import type { IconName, IconStyle } from "healing-icons";
import { styles } from "healing-icons";   // ["outline", "outline-duo", "fill", "glyph-duo"]
```

## Links

[Changelog](https://unpkg.com/healing-icons/CHANGELOG.md) · [All icons](https://healing-icons.vercel.app) ·
License: [MIT](https://unpkg.com/healing-icons/LICENSE) © Hoang Huy Linh
