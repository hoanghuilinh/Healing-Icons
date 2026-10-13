// Renders the Figma Community images: icon.png (128×128) and cover.png (1920×1080).
//   npm run build:icons && node apps/figma-plugin/assets/render.mjs
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../..');
// Playwright is installed for the website's e2e tests.
const { chromium } = createRequire(path.join(root, 'apps/web/package.json'))('@playwright/test');

// One column per icon, one row per style.
const NAMES = ['heart', 'star', 'bell', 'house', 'camera', 'calendar', 'lock', 'envelope'];
const STYLES = ['outline', 'outline-duo', 'fill', 'glyph-duo'];
const svg = (style, name) => readFileSync(path.join(root, `packages/healing-icons/svg/${style}/${name}.svg`), 'utf8');
const ROWS = STYLES.map((style) => ({ style, icons: NAMES.map((name) => svg(style, name)) }));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.addInitScript((rows) => (window.ROWS = rows), ROWS);
await page.goto(pathToFileURL(path.join(dir, 'cover.html')).href);
await page.waitForLoadState('networkidle');
await page.screenshot({ path: path.join(dir, 'cover.png') });

await page.setViewportSize({ width: 128, height: 128 });
await page.setContent(`<body style="margin:0"><img src="${pathToFileURL(path.join(root, 'apps/web/public/logo.png')).href}" width="128" height="128"></body>`);
await page.waitForLoadState('networkidle');
await page.screenshot({ path: path.join(dir, 'icon.png'), omitBackground: true });
await browser.close();
console.log('✔ cover.png and icon.png');
