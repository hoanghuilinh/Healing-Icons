# Healing Icons for Figma

A Figma plugin for the Healing Icons set. Plain JavaScript, no build step.

- **Insert icons**: search by name or tag, pick a style, size and color, click to insert. Works in Figma Design,
  FigJam and Slides. Icons go into the selected frame (or auto-layout), otherwise to the middle of the screen.
- **Build library: style variants**: one component set per icon with a `Style` variant
  (outline, outline-duo, fill, glyph-duo), a page per category.
- **Build library: a page per style**: a page per style, components named `<Category>/<name>`.

Icon data comes from the website (`https://healing-icons.vercel.app/data-manifest.json` and the `/data/*.json`
files it lists), so the plugin always has the icons that are live on the site.

## Run it

1. Figma desktop app → **Plugins → Development → Import plugin from manifest…** → pick `apps/figma-plugin/manifest.json`.
2. Run it from **Plugins → Development → Healing Icons**.

## Update the library files

The two library files live in the "Hoàng Huy Linh" team:

| File | Command |
| --- | --- |
| [Healing Icons (variants)](https://www.figma.com/design/PGsXaIHrG5OHgd3vQ2sMkL) | Build library: style variants |
| [Healing Icons (styles)](https://www.figma.com/design/4v1geGdMLOCcYbIREQgd5t) | Build library: a page per style |

Open the file, run the command, press **Build library** and wait a few minutes. Pages the plugin made are rebuilt;
other pages are left alone. Then **Assets → Publish** to update the team library. Re-run after new icons are released.

## Publish to the Figma Community

Figma assigns the real plugin `id` on the first publish: **Plugins → Development → Healing Icons → Publish**.
Replace `"id"` in `manifest.json` with the one Figma gives you and commit it.

Listing (images in `assets/`, re-render with `node apps/figma-plugin/assets/render.mjs`):

- **Icon**: `assets/icon.png` · **Cover**: `assets/cover.png`
- **Tagline**: 3,500+ free icons in 4 styles: search and insert in one click.
- **Description**:
  Healing Icons is a free, MIT-licensed set of 3,500+ icons in 4 styles: outline, outline-duo, fill and glyph-duo.
  Search by name or tag, pick a style, size and color, and click an icon to insert it. Icons go into the selected
  frame or auto-layout, or the middle of the screen. Works in Figma Design, FigJam and Slides.
  Also available for React, Vue, Svelte, Angular, React Native and as a web component: https://healing-icons.vercel.app/docs
- **Category**: Design tools · Icons
- **Network access**: healing-icons.vercel.app, for the icon data.
