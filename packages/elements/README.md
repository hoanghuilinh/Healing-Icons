<p align="center">
  <a href="https://healing-icons.vercel.app">
    <img src="https://healing-icons.vercel.app/logo.png" width="72" height="72" alt="Healing Icons logo">
  </a>
</p>

<h1 align="center">@healing-icons/elements</h1>

<p align="center">3,500+ icons in 4 styles as a <code>&lt;healing-icon&gt;</code> web component. Any framework or none, from npm or a CDN. MIT.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@healing-icons/elements"><img src="https://img.shields.io/npm/v/@healing-icons/elements?color=047857&label=npm" alt="npm version"></a>
  <img src="https://img.shields.io/npm/l/@healing-icons/elements?color=047857" alt="MIT license">
  <img src="https://img.shields.io/badge/styles-outline%20%C2%B7%20outline--duo%20%C2%B7%20fill%20%C2%B7%20glyph--duo-10b981" alt="4 styles">
</p>

<p align="center"><a href="https://healing-icons.vercel.app"><b>Browse all icons →</b></a></p>

## From a CDN (no build step)

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@healing-icons/elements/dist/lazy.js"></script>

<healing-icon name="heart"></healing-icon>
<healing-icon name="heart" variant="fill" size="32" color="tomato" label="Favorite"></healing-icon>
```

The lazy build loads each icon the first time it is used (about 1 KB per icon). Pin a version in production:
`https://cdn.jsdelivr.net/npm/@healing-icons/elements@0.7.0/dist/lazy.js`.

## With a bundler

```bash
npm install @healing-icons/elements
```

Import the element once, and each icon you use. Importing an icon registers it:

```js
import "@healing-icons/elements";
import "@healing-icons/elements/outline/heart";
import "@healing-icons/elements/fill/star";
```

```html
<healing-icon name="heart"></healing-icon>
<healing-icon name="star" variant="fill"></healing-icon>
```

Icon modules are named like the icons (`<style>/<name>`), for the styles `outline`, `outline-duo`, `fill` and `glyph-duo`.

## Attributes

| Attribute | Default | |
| --- | --- | --- |
| `name` | | Icon name, e.g. `arrow-left` |
| `variant` | `outline` | Style |
| `size` | `24` | Width and height (number or CSS length) |
| `color` | `currentColor` | Icon color; single-color icons follow the CSS text color |
| `secondary-color` | `color` | Color of the secondary layer of duo icons |
| `stroke-width` | icon's own | Stroke width of outline icons, in viewBox units (icons use an 18-unit grid) |
| `absolute-stroke-width` | off | Treat `stroke-width` as pixels, the same at every `size` |
| `label` | | Accessible name (`role="img"`); without it the icon is `aria-hidden` |

The icon renders in a shadow root. Style the inner SVG with `healing-icon::part(svg) { … }`.

## Animations

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@healing-icons/elements@0.8/dist/animations.css">
<healing-icon name="loader" class="hi-spin" label="Loading"></healing-icon>
```

Also `hi-pulse`, `hi-beat`, `hi-fade`, `hi-bounce`, `hi-shake`, `hi-wiggle` and `hi-float` (with a bundler:
`import "@healing-icons/elements/animations.css"`).

## In frameworks

- **Vue**: tell the compiler it is a custom element: `compilerOptions.isCustomElement = (tag) => tag === "healing-icon"`.
- **Angular**: add `CUSTOM_ELEMENTS_SCHEMA` to the component's `schemas`.
- **React 19, Svelte, Solid, Lit**: works as is.

Prefer the framework packages when you have one: [`@healing-icons/react`](https://www.npmjs.com/package/@healing-icons/react),
[`vue`](https://www.npmjs.com/package/@healing-icons/vue), [`svelte`](https://www.npmjs.com/package/@healing-icons/svelte),
[`angular`](https://www.npmjs.com/package/@healing-icons/angular), [`react-native`](https://www.npmjs.com/package/@healing-icons/react-native).

## Links

[Docs](https://healing-icons.vercel.app/docs) · [Changelog](https://unpkg.com/@healing-icons/elements/CHANGELOG.md) ·
[All icons](https://healing-icons.vercel.app) · License: [MIT](https://unpkg.com/@healing-icons/elements/LICENSE) © Hoang Huy Linh
