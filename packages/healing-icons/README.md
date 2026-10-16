<p align="center">
  <a href="https://healing-icons.vercel.app">
    <img src="https://healing-icons.vercel.app/logo.png" width="72" height="72" alt="Healing Icons logo">
  </a>
</p>

<h1 align="center">Healing Icons</h1>

<p align="center">3,500+ SVG icons in 4 styles, with components for React, Vue, Svelte, Angular, React Native and Web Components. MIT.</p>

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
| [`@healing-icons/svelte`](https://www.npmjs.com/package/@healing-icons/svelte) | Svelte 5 components |
| [`@healing-icons/angular`](https://www.npmjs.com/package/@healing-icons/angular) | Angular standalone component |
| [`@healing-icons/react-native`](https://www.npmjs.com/package/@healing-icons/react-native) | React Native (react-native-svg) |
| [`@healing-icons/elements`](https://www.npmjs.com/package/@healing-icons/elements) | `<healing-icon>` web component: any framework, plain HTML, CDN |
| [`@healing-icons/font`](https://www.npmjs.com/package/@healing-icons/font) | Icon fonts (TTF + WOFF2) with ligatures: Figma, Office, Windows apps, web |
| `healing-icons` (this one) | Optimized SVG files, sprites, metadata and types, for any framework or tool |

Guides for each: [healing-icons.vercel.app/docs](https://healing-icons.vercel.app/docs).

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

## From a CDN

Every file is on jsDelivr and unpkg. Pin the version in production:

```html
<img src="https://cdn.jsdelivr.net/npm/healing-icons@0.7/svg/outline/heart.svg" width="24" height="24" alt="">
```

An `<img>` can't use the page's text color. To recolor a CDN icon, use it as a CSS mask:

```css
.icon-heart {
  width: 24px; height: 24px;
  background: currentColor;
  mask: url(https://cdn.jsdelivr.net/npm/healing-icons@0.7/svg/outline/heart.svg) center / contain no-repeat;
}
```

For many icons on a page without a build step, use the web component:
[`@healing-icons/elements`](https://www.npmjs.com/package/@healing-icons/elements).

## Sprite

Build an SVG sprite with just the icons you use, then reference them with `<use>`:

```bash
npx healing-icons sprite heart star arrow-left --style outline --out public/icons.svg
```

```html
<svg width="24" height="24"><use href="/icons.svg#heart"/></svg>
```

`--all` adds every icon of a style. The same builder is available in code:

```js
import { createSprite } from "healing-icons/sprite";

createSprite([["heart", heartSvgMarkup]]);   // "<svg …><symbol id=\"heart\" …>…</symbol></svg>"
```

## Search

Find icons from the terminal, with the same search as the website (synonyms, small typos, Vietnamese, old names):

```bash
npx healing-icons search shopping cart
npx healing-icons search trash --style fill --limit 5 --json
```

In code:

```js
import { rankIcons } from "healing-icons/search";
import icons from "healing-icons/icons.json" with { type: "json" };

rankIcons(icons, "hart", (icon) => icon)[0].name;   // "heart"
```

## Animations

`healing-icons/animations.css` (also in every component package) adds `hi-spin`, `hi-spin-reverse`, `hi-pulse`,
`hi-beat`, `hi-fade`, `hi-bounce`, `hi-shake`, `hi-wiggle` and `hi-float`, tunable with `--hi-animation-duration`
and friends, and off for people who ask for reduced motion:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/healing-icons@0.8/dist/animations.css">
<img src="https://cdn.jsdelivr.net/npm/healing-icons@0.8/svg/outline/loader.svg" class="hi-spin" alt="Loading">
```

## Icon font

Every style is also an icon font (TTF + WOFF2) in
[`@healing-icons/font`](https://www.npmjs.com/package/@healing-icons/font). Type an icon's name in the font and it
becomes the icon, so after installing the `.ttf` it works in **Figma**, Word and PowerPoint. On the web:
`<i class="hi-font-outline hi-heart"></i>`; in Windows apps, the fixed `codepoint` listed in `icons.json`.

## Metadata and types

`healing-icons/icons.json` lists every icon with its component name, category, available styles, search tags,
icon-font `codepoint` (plus `aliases`, the old names of renamed icons; those keep working as deprecated copies until a major version).

```ts
import type { IconName, IconStyle } from "healing-icons";
import { styles } from "healing-icons";   // ["outline", "outline-duo", "fill", "glyph-duo"]
```

## Links

[Docs](https://healing-icons.vercel.app/docs) · [Changelog](https://unpkg.com/healing-icons/CHANGELOG.md) · [All icons](https://healing-icons.vercel.app) ·
License: [MIT](https://unpkg.com/healing-icons/LICENSE) © Hoang Huy Linh
