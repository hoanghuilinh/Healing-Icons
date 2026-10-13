# Changelog

All notable changes to the `healing-icons` package. Add entries under **Unreleased**;
the Release workflow turns that section into the new version and the GitHub Release notes.

## Unreleased

- Package now ships `LICENSE` (MIT) and this changelog.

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
