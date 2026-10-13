// Renders the Figma Community carousel: slide-1.png (plugin search) and slide-2.png (style switching).
// slide-library.png (a screenshot of the variants library in Figma) is added by hand to assets/.
//   node apps/figma-plugin/assets/render-slides.mjs
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../..');
const { chromium } = createRequire(path.join(root, 'apps/web/package.json'))('@playwright/test');
const browser = await chromium.launch();

// The plugin UI on its own, with live data from the website, as the insert command shows it.
async function pluginShot(file, query, style) {
  const page = await browser.newPage({ viewport: { width: 380, height: 560 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(path.join(root, 'apps/figma-plugin/ui.html')).href);
  await page.evaluate(() => window.postMessage({ pluginMessage: { type: 'init', command: 'insert' } }, '*'));
  await page.waitForSelector('#grid button');
  if (style) {
    await page.selectOption('#style', style);
    await page.waitForTimeout(1500);
  }
  if (query) await page.fill('#q', query);
  await page.waitForTimeout(300);
  await page.screenshot({ path: file });
  await page.close();
}

async function slide(out, data) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.addInitScript((s) => (window.SLIDE = s), data);
  await page.goto(pathToFileURL(path.join(dir, 'slide.html')).href);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(dir, out) });
  await page.close();
}

const tmp = (name) => path.join(dir, `.${name}`);
await pluginShot(tmp('ui-search.png'), 'heart', 'outline');
await pluginShot(tmp('ui-fill.png'), 'heart', 'fill');

await slide('slide-1.png', {
  step: 'Insert',
  title: 'Search 3,500+ icons',
  text: 'Type a name or a tag, click an icon, and it lands in the selected frame. Works in Figma, FigJam and Slides.',
  img: pathToFileURL(tmp('ui-search.png')).href,
});
await slide('slide-2.png', {
  step: 'Styles',
  title: 'Four styles, any size and color',
  text: 'Outline, outline-duo, fill and glyph-duo. Pick the size and color before you insert.',
  img: pathToFileURL(tmp('ui-fill.png')).href,
});
if (existsSync(path.join(dir, '.library.png'))) {
  await slide('slide-3.png', {
    step: 'Library',
    title: 'A ready-made library',
    text: 'Every icon is a component set with a Style variant, so you can switch styles from the properties panel.',
    img: pathToFileURL(path.join(dir, '.library.png')).href,
  });
}
await browser.close();
console.log('✔ slides');
