---
name: add-icon
description: Add a Healing Icons icon to the user's code, with the right import for the package and framework the project uses (React, Vue, Svelte, Angular, React Native, Web Components or SVG). Use when the user asks to add, insert or use an icon ("add a trash icon to the delete button").
argument-hint: "<icon name or concept> [style:fill] [location:file or component]"
---

# Add a Healing Icons icon

## 1. Find the icon

If the argument isn't an exact icon name, use the `suggest-icon` skill (or run `npx --yes healing-icons search <words> --json`) and pick the best match. Never invent names.

## 2. See how the project uses Healing Icons

Read `package.json` (and the existing imports of `@healing-icons/*` in the code):

| Dependency | Import | Usage |
| --- | --- | --- |
| `@healing-icons/react` | `import { TrashIcon } from "@healing-icons/react/<style>";` | `<TrashIcon />` |
| `@healing-icons/react-native` | `import TrashIcon from "@healing-icons/react-native/<style>/TrashIcon";` | `<TrashIcon color="#111" />` (no inherited color) |
| `@healing-icons/vue` | `import { TrashIcon } from "@healing-icons/vue/<style>";` | `<TrashIcon />` |
| `@healing-icons/svelte` | `import TrashIcon from "@healing-icons/svelte/<style>/TrashIcon";` | `<TrashIcon />` |
| `@healing-icons/angular` | `import { HealingIcon } from "@healing-icons/angular"; import { TrashIcon } from "@healing-icons/angular/<style>";` | add `HealingIcon` to `imports`, expose `TrashIcon` on the class, `<healing-icon [icon]="TrashIcon" />` |
| `@healing-icons/elements` | `import "@healing-icons/elements"; import "@healing-icons/elements/<style>/trash";` | `<healing-icon name="trash" variant="<style>"></healing-icon>` (omit `variant` for outline) |
| `healing-icons` only | `import url from "healing-icons/svg/<style>/trash.svg";` | `<img src={url} alt="" />` |

`<style>` is `outline` (default), `outline-duo`, `fill` or `glyph-duo`. Use the style the user asked for; otherwise the style the project already uses; otherwise `outline`.

No Healing Icons package yet? Pick the one for the framework, tell the user, and install it with the project's package manager (`npm install @healing-icons/react`, React Native also needs `react-native-svg`). Plain HTML pages can use the CDN instead:

```html
<script type="module" src="https://cdn.jsdelivr.net/npm/@healing-icons/elements/dist/lazy.js"></script>
<healing-icon name="trash"></healing-icon>
```

## 3. Insert it

- Follow the file's existing import style and grouping; merge into an existing import from the same entry instead of adding a duplicate.
- Props (same in every package): `size` (default 24), `color` (defaults to the text color), `secondaryColor` (duo styles), `strokeWidth`, `absoluteStrokeWidth`, `title`.
- Accessibility: an icon next to visible text needs nothing. An icon-only button or link needs `aria-label` on the button/link. An icon that carries meaning on its own gets a `title`.
- Animations: `import "@healing-icons/<package>/animations.css"` once, then a class such as `hi-spin` (loading) or `hi-beat`.

If the location is unclear, show the code and ask where it should go. Finish by naming the icon you used and linking `https://healing-icons.vercel.app/icons/<name>`.
