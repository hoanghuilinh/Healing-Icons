# Changelog

All notable changes to the `healing-icons` package. Add entries under **Unreleased**;
the Release workflow turns that section into the new version and the GitHub Release notes.

## Unreleased

## 0.7.0 - 2026-10-13

- **New package `@healing-icons/svelte`**: Svelte 5 components with the same props, single-icon imports
  (`@healing-icons/svelte/fill/HeartIcon`), `IconName` and `DynamicIcon`.
- **New package `@healing-icons/elements`**: a `<healing-icon name="heart" variant="fill">` web component for any
  framework or plain HTML. Import the icons you use, or load `dist/lazy.js` from a CDN to fetch icons on demand.
- **New package `@healing-icons/angular`**: standalone `<healing-icon [icon]="HeartIcon">` component (Angular 17+,
  server rendering supported), tree-shakable icon data per style, and `<healing-dynamic-icon name="…">`.
- **New package `@healing-icons/react-native`**: the React components rendered with `react-native-svg`
  (same props; `title` becomes the accessibility label).
- **Sprites**: `npx healing-icons sprite heart star --style fill --out icons.svg` builds an SVG sprite with the
  icons you pick (`--all` for a whole style); `createSprite()` from `healing-icons/sprite` does the same in code.
- README: using the SVG files from a CDN (jsDelivr / unpkg), including recoloring with a CSS mask.

## 0.6.0 - 2026-10-13

- **Breaking: components moved to their own packages** so you only download what you use
  (13 MB instead of 36 MB):
  - React: `healing-icons` → **`@healing-icons/react`** (`healing-icons/fill` → `@healing-icons/react/fill`, …)
  - Vue: `healing-icons/vue` → **`@healing-icons/vue`**
  - `healing-icons` keeps the SVG files, `icons.json`, and the `IconName` / `IconStyle` types.
  Props, component names and import paths inside each package are unchanged.

## 0.5.0 - 2026-10-13

- **`strokeWidth` and `absoluteStrokeWidth` props** (React and Vue) for outline icons.
- **Single-icon imports**: `healing-icons/<style>/<Component>` and `healing-icons/vue/<style>/<Component>`.
- **`IconName` and `IconStyle` types** listing every icon name and style.
- **`DynamicIcon`** (`healing-icons/dynamic`, `healing-icons/vue/dynamic`) loads an icon by name on demand;
  each style's name map is loaded lazily, so the entry adds under 1 KB.
- Package now ships `LICENSE` (MIT) and this changelog.
- Tests for the build output, React and Vue rendering, TypeScript consumers and the package size.

## 0.4.0 - 2026-10-13

- **Vue 3 components**: `import { HeartIcon } from "healing-icons/vue"` (outline) and
  `healing-icons/vue/<style>` for every style. Same props as React: `size`, `color`,
  `secondaryColor`, `title`; other attributes fall through to the `<svg>`.
- React output is unchanged.

## 0.3.0 - 2026-10-12

- Search tags: `icons.json` lists the tags of every icon.

## 0.2.0 - 2026-10-12

- First public release: 3,500+ icons in 4 styles (`outline`, `outline-duo`, `fill`, `glyph-duo`)
  as React components and optimized SVG files.
