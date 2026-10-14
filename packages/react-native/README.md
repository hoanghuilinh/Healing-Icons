<p align="center">
  <a href="https://healing-icons.vercel.app">
    <img src="https://healing-icons.vercel.app/logo.png" width="72" height="72" alt="Healing Icons logo">
  </a>
</p>

<h1 align="center">@healing-icons/react-native</h1>

<p align="center">3,500+ icons in 4 styles as React Native components. Tree-shakable, typed, MIT.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@healing-icons/react-native"><img src="https://img.shields.io/npm/v/@healing-icons/react-native?color=047857&label=npm" alt="npm version"></a>
  <img src="https://img.shields.io/npm/l/@healing-icons/react-native?color=047857" alt="MIT license">
  <img src="https://img.shields.io/badge/styles-outline%20%C2%B7%20outline--duo%20%C2%B7%20fill%20%C2%B7%20glyph--duo-10b981" alt="4 styles">
</p>

<p align="center"><a href="https://healing-icons.vercel.app"><b>Browse all icons →</b></a></p>

Also available for [React, Vue, Svelte, Angular and Web Components](https://healing-icons.vercel.app/docs)

## Install

```bash
npm install @healing-icons/react-native react-native-svg
```

With Expo: `npx expo install react-native-svg`, then `npm install @healing-icons/react-native`.

## Usage

```jsx
import { HeartIcon } from "@healing-icons/react-native";              // outline (default)
import { HeartIcon as HeartFill } from "@healing-icons/react-native/fill";

export function Like() {
  return (
    <>
      <HeartIcon />
      <HeartFill size={32} color="tomato" title="Favorite" />
    </>
  );
}
```

Styles: `@healing-icons/react-native/outline`, `/outline-duo`, `/fill`, `/glyph-duo`. Every icon is exported as
`<PascalName>Icon` and is its own module. Metro does not tree-shake, so in apps prefer single-icon imports:

```js
import HeartIcon from "@healing-icons/react-native/outline/HeartIcon";
```

## Props

| Prop | Default | |
| --- | --- | --- |
| `size` | `24` | Width and height |
| `color` | `"black"` | Icon color (React Native has no inherited text color) |
| `secondaryColor` | `color` | Color of the secondary layer of duo icons |
| `strokeWidth` | icon's own | Stroke width of outline icons, in viewBox units (icons use an 18-unit grid) |
| `absoluteStrokeWidth` | `false` | Treat `strokeWidth` as pixels, the same at every `size` |
| `title` | | Accessibility label; without it the icon is hidden from screen readers |

Other `react-native-svg` props (`style`, `onPress`, `testID`, …) are passed to the `<Svg>`.

## Defaults for the whole app

```jsx
import { HealingIconsProvider } from "@healing-icons/react-native";

<HealingIconsProvider size={20} color="#14201b" variant="fill">   {/* variant: DynamicIcon's default style */}
  <App />
</HealingIconsProvider>
```

Props on an icon still win.

## Icon names from data

`IconName` is a union of every icon name. `DynamicIcon` loads one icon by name when it is only known at runtime.
Prefer static imports when you can: Metro puts every icon (all styles) in the app bundle when `DynamicIcon` is used.

```jsx
import { DynamicIcon } from "@healing-icons/react-native/dynamic";

<DynamicIcon name={item.icon} variant="fill" fallback={<View style={{ width: 24 }} />} />
```

## Links

[Docs](https://healing-icons.vercel.app/docs) · [Changelog](https://unpkg.com/@healing-icons/react-native/CHANGELOG.md) ·
[All icons](https://healing-icons.vercel.app) · License: [MIT](https://unpkg.com/@healing-icons/react-native/LICENSE) © Hoang Huy Linh
