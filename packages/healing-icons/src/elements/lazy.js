// <healing-icon> that loads any icon on first use, from the files next to this module.
// Made for CDN / no-build pages: <script type="module" src="https://cdn.jsdelivr.net/npm/@healing-icons/elements/dist/lazy.js">
// Bundlers can't follow these imports; with a bundler, import the icons you use instead.
import { setLoader } from './registry.js';

export * from './index.js';

setLoader((style, name) =>
  import(/* @vite-ignore */ /* webpackIgnore: true */ new URL(`./${style}/${name}.js`, import.meta.url).href),
);
