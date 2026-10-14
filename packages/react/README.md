<p align="center">
  <a href="https://healing-icons.vercel.app">
    <img src="https://healing-icons.vercel.app/logo.png" width="72" height="72" alt="Healing Icons logo">
  </a>
</p>

<h1 align="center">@healing-icons/react</h1>

<p align="center">3,500+ icons in 4 styles as React components. Tree-shakable, typed, MIT.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@healing-icons/react"><img src="https://img.shields.io/npm/v/@healing-icons/react?color=047857&label=npm" alt="npm version"></a>
  <img src="https://img.shields.io/npm/l/@healing-icons/react?color=047857" alt="MIT license">
  <img src="https://img.shields.io/badge/styles-outline%20%C2%B7%20outline--duo%20%C2%B7%20fill%20%C2%B7%20glyph--duo-10b981" alt="4 styles">
</p>

<p align="center"><a href="https://healing-icons.vercel.app"><b>Browse all icons →</b></a></p>

Also available: [`@healing-icons/vue`](https://www.npmjs.com/package/@healing-icons/vue) · plain SVG files in [`healing-icons`](https://www.npmjs.com/package/healing-icons)

## Install

```bash
npm install @healing-icons/react
```

## Usage

```jsx
import { HeartIcon } from "@healing-icons/react";               // outline (default)
import { HeartIcon as HeartFill } from "@healing-icons/react/fill";

<HeartIcon />                                   // 24px, inherits text color
<HeartIcon size={32} color="tomato" />
<HeartFill title="Favorite" />                  // accessible label (otherwise aria-hidden)
```

Styles: `@healing-icons/react/outline`, `/outline-duo`, `/fill`, `/glyph-duo`.

Every icon is exported as `<PascalName>Icon` (`arrow-left` → `ArrowLeftIcon`; names starting with a digit
become `Icon<Name>`). Each icon is its own module, so bundlers only include the icons you import.

Duo icons have a secondary layer you can color separately:

```jsx
import { AirplayIcon } from "@healing-icons/react/glyph-duo";

<AirplayIcon color="#047857" secondaryColor="#6ee7b7" />
```

## Props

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

## Defaults for the whole app

```jsx
import { HealingIconsProvider } from "@healing-icons/react";

<HealingIconsProvider size={20} strokeWidth={1.75} variant="fill">   {/* variant: DynamicIcon's default style */}
  <App />
</HealingIconsProvider>
```

Props on an icon still win. With React Server Components, the provider applies to icons in client components.

## Animations

```jsx
import "@healing-icons/react/animations.css";

<LoaderIcon className="hi-spin" />   // also hi-pulse, hi-beat, hi-fade, hi-bounce, hi-shake, hi-wiggle, hi-float
```

## Import a single icon

Each icon is also available on its own path, which keeps dev servers fast in large apps:

```jsx
import HeartIcon from "@healing-icons/react/outline/HeartIcon";
```

## Icon names from data

`IconName` is a union of every icon name. `DynamicIcon` loads one icon on demand when the name is only known at
runtime (CMS, config…). Prefer static imports when you can: they are smaller.

```tsx
import type { IconName } from "@healing-icons/react";
import { DynamicIcon } from "@healing-icons/react/dynamic";

const menu: { label: string; icon: IconName }[] = [{ label: "Home", icon: "house" }];

<DynamicIcon name={item.icon} variant="fill" size={20} fallback={<span className="w-5" />} />
```

## Links

[Changelog](https://unpkg.com/@healing-icons/react/CHANGELOG.md) · [All icons](https://healing-icons.vercel.app) ·
License: [MIT](https://unpkg.com/@healing-icons/react/LICENSE) © Hoang Huy Linh
