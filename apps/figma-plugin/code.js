// Healing Icons for Figma: main thread (has the document, no network).
// ui.html fetches the icon data from the website and sends it here.
//
// Commands (manifest.json):
//   insert          search and insert icons
//   build-variants  build the library: one component set per icon, variant "Style", a page per category
//   build-pages     build the library: a page per style, components named "<Category>/<name>"

const ICON_SIZE = 24;
const GRID_WIDTH = 1200;
const ACRONYMS = ['ai', 'ar', 'vr', 'ui', 'ux', '3d', 'tv'];

/** "animals-nature" -> "Animals & Nature", "ar-vr" -> "AR & VR" (same as the website). */
function categoryLabel(name) {
  if (name === 'no-category') return 'Uncategorized';
  const words = name.split('-').map((w) => (ACRONYMS.includes(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)));
  return words.length === 2 ? words.join(' & ') : words.join(' ');
}

/** SVG markup at a pixel size, with currentColor replaced (Figma has no CSS color to inherit). */
function prepareSvg(svg, size, color) {
  return svg.replace('<svg ', `<svg width="${size}" height="${size}" `).replace(/currentColor/g, color || '#000000');
}

function svgNode(svg, size, color) {
  const frame = figma.createNodeFromSvg(prepareSvg(svg, size, color));
  // Shapes scale with the icon when an instance is resized.
  for (const child of frame.findAll(() => true)) {
    if ('constraints' in child) child.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
  }
  return frame;
}

/** Auto-layout frame that hugs its content, with extra frame properties. */
function autoLayout(direction, props) {
  const frame = figma.createFrame();
  frame.layoutMode = direction;
  frame.primaryAxisSizingMode = 'AUTO';
  frame.counterAxisSizingMode = 'AUTO';
  Object.assign(frame, props);
  return frame;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The page with this name, or a new one. Pages load on demand ("dynamic-page"), so an existing
 * page is loaded before its content is read or cleared.
 */
async function freshPage(name) {
  let page = figma.root.children.find((p) => p.name === name);
  if (page) {
    await page.loadAsync();
  } else {
    page = figma.createPage();
    page.name = name;
  }
  return page;
}

async function loadFonts() {
  await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
  await figma.loadFontAsync({ family: 'Inter', style: 'Semi Bold' });
}

function text(characters, size, bold) {
  const t = figma.createText();
  t.fontName = { family: 'Inter', style: bold ? 'Semi Bold' : 'Regular' };
  t.fontSize = size;
  t.characters = characters;
  return t;
}

/** A titled, wrapping grid for one category: returns the grid to fill. */
function categoryBlock(parent, title, count) {
  const block = autoLayout('VERTICAL', { name: title, itemSpacing: 16, fills: [] });
  parent.appendChild(block);
  block.appendChild(text(`${title}  ·  ${count}`, 20, true));
  const grid = autoLayout('HORIZONTAL', { name: 'Icons', itemSpacing: 16, fills: [] });
  grid.layoutWrap = 'WRAP';
  grid.counterAxisSpacing = 16;
  block.appendChild(grid);
  grid.resize(GRID_WIDTH, grid.height);
  grid.primaryAxisSizingMode = 'FIXED';
  return grid;
}

function pageRoot(page, name) {
  for (const child of [...page.children]) child.remove();
  const root = autoLayout('VERTICAL', { name, itemSpacing: 64, paddingTop: 80, paddingBottom: 80, paddingLeft: 80, paddingRight: 80 });
  root.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
  page.appendChild(root);
  root.x = 0;
  root.y = 0;
  return root;
}

/** icons: [{ name, category, tags, svgs: { style: svg } }] grouped by category, in category order. */
function byCategory(icons) {
  const groups = new Map();
  for (const icon of icons) {
    if (!groups.has(icon.category)) groups.set(icon.category, []);
    groups.get(icon.category).push(icon);
  }
  // Uncategorized last.
  return [...groups].sort(([a], [b]) => (a === 'no-category') - (b === 'no-category') || a.localeCompare(b));
}

/** Merges the per-style rows ([name, category, svg, tags]) into one entry per icon. */
function mergeRows(styles, rowsByStyle) {
  const icons = new Map();
  for (const style of styles) {
    for (const [name, category, svg, tags] of rowsByStyle[style]) {
      const icon = icons.get(name) || { name, category, tags, svgs: {} };
      icon.svgs[style] = svg;
      icons.set(name, icon);
    }
  }
  return [...icons.values()].sort((a, b) => a.name.localeCompare(b.name));
}

async function coverPage(info, lines) {
  const page = await freshPage('Healing Icons');
  figma.root.insertChild(0, page);
  const root = pageRoot(page, 'Cover');
  root.itemSpacing = 16;
  root.appendChild(text('Healing Icons', 48, true));
  root.appendChild(text(`${info.count.toLocaleString('en')} icons · ${info.styles.join(', ')} · MIT`, 18, false));
  for (const line of lines) root.appendChild(text(line, 14, false));
  root.appendChild(text(`Built ${new Date().toISOString().slice(0, 10)} from healing-icons.vercel.app`, 12, false));
  return page;
}

/** Library with one component set per icon (variant property "Style"), one page per category. */
async function buildVariants(styles, rowsByStyle, progress) {
  await loadFonts();
  const icons = mergeRows(styles, rowsByStyle);
  const groups = byCategory(icons);
  let done = 0;
  for (const [category, list] of groups) {
    const label = categoryLabel(category);
    const page = await freshPage(label);
    await figma.setCurrentPageAsync(page);
    const grid = categoryBlock(pageRoot(page, label), label, list.length);
    for (const icon of list) {
      const variants = styles
        .filter((s) => icon.svgs[s])
        .map((s) => {
          const component = figma.createComponentFromNode(svgNode(icon.svgs[s], ICON_SIZE));
          component.name = `Style=${s}`;
          return component;
        });
      const set = figma.combineAsVariants(variants, grid);
      set.name = icon.name;
      set.description = icon.tags.join(', ');
      set.layoutMode = 'HORIZONTAL';
      set.primaryAxisSizingMode = 'AUTO';
      set.counterAxisSizingMode = 'AUTO';
      set.itemSpacing = 8;
      set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 8;
      done++;
      if (done % 40 === 0) {
        progress(done, icons.length);
        await tick();
      }
    }
  }
  const cover = await coverPage({ count: icons.length, styles }, [
    'Each icon is a component set with a "Style" variant: insert one, then switch the style in the properties panel.',
    'Pages hold one category each; search the Assets panel by name or tag.',
  ]);
  orderPages(groups.map(([category]) => categoryLabel(category)));
  await removeEmptyDefaultPage();
  await figma.setCurrentPageAsync(cover);
  return icons.length;
}

/** Library with a page per style; components are named "<Category>/<name>". */
async function buildPages(styles, rowsByStyle, progress) {
  await loadFonts();
  const total = styles.reduce((n, s) => n + rowsByStyle[s].length, 0);
  let done = 0;
  for (const style of styles) {
    const page = await freshPage(style);
    await figma.setCurrentPageAsync(page);
    const root = pageRoot(page, style);
    const icons = rowsByStyle[style].map(([name, category, svg, tags]) => ({ name, category, tags, svgs: { [style]: svg } }));
    for (const [category, list] of byCategory(icons)) {
      const label = categoryLabel(category);
      const grid = categoryBlock(root, label, list.length);
      for (const icon of list.sort((a, b) => a.name.localeCompare(b.name))) {
        const component = figma.createComponentFromNode(svgNode(icon.svgs[style], ICON_SIZE));
        component.name = `${label}/${icon.name}`;
        component.description = icon.tags.join(', ');
        grid.appendChild(component);
        done++;
        if (done % 60 === 0) {
          progress(done, total);
          await tick();
        }
      }
    }
  }
  const cover = await coverPage({ count: Math.max(...styles.map((s) => rowsByStyle[s].length)), styles }, [
    'One page per style. Components are named "<Category>/<name>", so the Assets panel shows them in folders.',
  ]);
  orderPages(styles);
  await removeEmptyDefaultPage();
  await figma.setCurrentPageAsync(cover);
  return total;
}

/** Puts the pages with these names right after the cover page, in this order. */
function orderPages(names) {
  names.forEach((name, i) => {
    const page = figma.root.children.find((p) => p.name === name);
    if (page) figma.root.insertChild(i + 1, page);
  });
}

async function removeEmptyDefaultPage() {
  const page = figma.root.children.find((p) => p.name === 'Page 1');
  if (!page || figma.root.children.length < 2) return;
  await page.loadAsync();
  if (page.children.length === 0) page.remove();
}

function insertIcon({ name, svg, size, color }) {
  const node = svgNode(svg, size, color);
  node.name = name;
  const { x, y } = figma.viewport.center;
  node.x = Math.round(x - size / 2);
  node.y = Math.round(y - size / 2);
  // Into the selected frame when there is one.
  const target = figma.currentPage.selection[0];
  if (target && (target.type === 'FRAME' || target.type === 'COMPONENT') && !target.layoutMode) {
    target.appendChild(node);
    node.x = Math.round((target.width - size) / 2);
    node.y = Math.round((target.height - size) / 2);
  } else if (target && 'layoutMode' in target && target.layoutMode !== 'NONE') {
    target.appendChild(node);
  }
  figma.currentPage.selection = [node];
}

function main() {
  const command = figma.command || 'insert';
  if (command !== 'insert' && figma.editorType !== 'figma') {
    figma.closePlugin('Building the library needs a Figma Design file.');
    return;
  }
  figma.showUI(__html__, { width: 380, height: command === 'insert' ? 560 : 300, themeColors: true });
  figma.ui.postMessage({ type: 'init', command });
  figma.ui.onmessage = async (msg) => {
    if (msg.type === 'insert') {
      insertIcon(msg);
    } else if (msg.type === 'build') {
      const build = msg.mode === 'variants' ? buildVariants : buildPages;
      try {
        const count = await build(msg.styles, msg.rows, (done, total) => figma.ui.postMessage({ type: 'progress', done, total }));
        figma.ui.postMessage({ type: 'built', count });
      } catch (e) {
        figma.ui.postMessage({ type: 'error', message: String((e && e.message) || e) });
      }
    } else if (msg.type === 'close') {
      figma.closePlugin();
    }
  };
}

// Not run when this file is evaluated outside Figma's plugin runtime (no __html__).
if (typeof __html__ !== 'undefined') main();
