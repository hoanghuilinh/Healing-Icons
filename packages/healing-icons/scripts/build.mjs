// Builds the healing-icons package from /icons/<style>/<category>/<name>.svg
//
//   svg/<style>/<name>.svg       optimized SVG files
//   dist/<style>/<Component>.js  one React component per file (tree-shakable)
//   dist/<style>/index.js(.d.ts) entry per style: import { HeartIcon } from "healing-icons/fill"
//   dist/index.js(.d.ts)         default style (outline)
//   dist/vue/...                 same layout with Vue 3 components: import { HeartIcon } from "healing-icons/vue/fill"
//   icons.json                   metadata: name, component, category, styles, tags
//   data/<style>.json            [name, category, svg, tags][] for the website (not published)
//
// Search tags live in icons/tags.json: { "<name>": ["tag", ...] }, shared by all styles.
import { readdir, readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { optimize } from 'svgo';
import { parseSync } from 'svgson';

const pkgDir = path.resolve(fileURLToPath(import.meta.url), '../..');
const iconsDir = path.resolve(pkgDir, '../../icons');
const DEFAULT_STYLE = 'outline';
const STYLE_ORDER = ['outline', 'outline-duo', 'fill', 'glyph-duo'];
const UNCATEGORIZED = 'no-category';

const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FORBIDDEN_TAGS = new Set(['script', 'foreignObject', 'iframe', 'object', 'embed']);
const ROOT_DROP = new Set(['width', 'height', 'x', 'y', 'xmlns', 'xmlns:xlink', 'class', 'id', 'version', 'style']);
const ATTR_ALIASES = { class: 'className', 'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace', 'xmlns:xlink': 'xmlnsXlink' };
const BLACK = new Set(['black', '#000', '#000000']);

const toPascal = (name) => name.split('-').map((p) => p[0].toUpperCase() + p.slice(1)).join('');
const componentName = (name) => {
  const pascal = toPascal(name);
  return /^\d/.test(pascal) ? `Icon${pascal}` : `${pascal}Icon`;
};

function optimizeSvg(source, idPrefix) {
  return optimize(source, {
    multipass: true,
    plugins: [
      'preset-default',
      'removeDimensions',
      'removeTitle',
      'removeDesc',
      'removeScripts',
      'convertStyleToAttrs',
      'removeXMLNS',
      { name: 'prefixIds', params: { prefix: idPrefix, delim: '-' } },
    ],
  }).data;
}

// Single-color icons are switched to currentColor so they can be recolored with CSS / the `color` prop.
function collectColors(node, colors = new Set()) {
  for (const key of ['fill', 'stroke', 'stop-color']) {
    const v = node.attributes?.[key]?.toLowerCase();
    if (v && v !== 'none' && v !== 'currentcolor' && !v.startsWith('url(')) colors.add(BLACK.has(v) ? '#000' : v);
  }
  node.children?.forEach((c) => collectColors(c, colors));
  return colors;
}

function applyCurrentColor(node) {
  for (const key of ['fill', 'stroke', 'stop-color']) {
    const v = node.attributes?.[key];
    if (v && v !== 'none' && !v.startsWith('url(')) node.attributes[key] = 'currentColor';
  }
  // svgo drops default black values, so gradient stops need an explicit color too
  if (node.name === 'stop' && !node.attributes['stop-color']) node.attributes['stop-color'] = 'currentColor';
  node.children?.forEach(applyCurrentColor);
}

function sanitize(node, file) {
  if (FORBIDDEN_TAGS.has(node.name)) throw new Error(`${file}: <${node.name}> is not allowed`);
  for (const [k, v] of Object.entries(node.attributes ?? {})) {
    if (/^on/i.test(k) || /^\s*javascript:/i.test(v)) throw new Error(`${file}: attribute "${k}" is not allowed`);
  }
  node.children?.forEach((c) => sanitize(c, file));
}

const camel = (attr) =>
  ATTR_ALIASES[attr] ?? (/^(aria|data)-/.test(attr) ? attr : attr.replace(/[-:]([a-z])/g, (_, c) => c.toUpperCase()));

const reactAttrs = (attrs) => Object.fromEntries(Object.entries(attrs).map(([k, v]) => [camel(k), v]));

// Compact node tree: [tag, attrs, children] or a text string.
// React needs camelCased attributes; Vue takes the SVG names as-is (mapAttrs = identity).
function toNodes(node, mapAttrs = reactAttrs) {
  return node.children
    .filter((c) => c.type === 'element' || (c.type === 'text' && c.value.trim()))
    .map((c) => (c.type === 'text' ? c.value : [c.name, mapAttrs(c.attributes), toNodes(c, mapAttrs)]));
}

function serialize(node) {
  if (node.type === 'text') return node.value;
  const attrs = Object.entries(node.attributes)
    .map(([k, v]) => ` ${k}="${String(v).replace(/"/g, '&quot;')}"`)
    .join('');
  return `<${node.name}${attrs}>${node.children.map(serialize).join('')}</${node.name}>`;
}

async function subdirs(dir) {
  return (await readdir(dir, { withFileTypes: true }).catch(() => []))
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();
}

function processIcon(source, file, idPrefix) {
  const root = parseSync(optimizeSvg(source, idPrefix));
  if (root.name !== 'svg') throw new Error(`${file}: root element must be <svg>`);
  sanitize(root, file);
  if (!root.attributes.viewBox) throw new Error(`${file}: missing viewBox`);
  if (collectColors(root).size <= 1) {
    applyCurrentColor(root);
    // Elements without a fill inherit it from the root (default black); point them at currentColor.
    if (!root.attributes.fill) root.attributes.fill = 'currentColor';
  }

  const rootAttrs = Object.fromEntries(Object.entries(root.attributes).filter(([k]) => !ROOT_DROP.has(k)));
  root.attributes = { xmlns: 'http://www.w3.org/2000/svg', ...rootAttrs };
  return {
    svg: serialize(root),
    attrs: reactAttrs(rootAttrs),
    nodes: toNodes(root),
    vueAttrs: rootAttrs,
    vueNodes: toNodes(root, (a) => ({ ...a })),
  };
}

const CREATE_ICON_JS = `import { createElement as h, forwardRef } from 'react';

const recolor = (a, c) => ({
  ...(a.fill !== 'none' ? { fill: c } : null),
  ...(a.stroke && a.stroke !== 'none' ? { stroke: c } : null),
});

const render = (n, i, secondary) =>
  typeof n === 'string'
    ? n
    : h(
        n[0],
        { key: i, ...n[1], ...(secondary && n[1]['data-color'] === 'color-2' ? recolor(n[1], secondary) : null) },
        ...n[2].map((c, j) => render(c, j, secondary)),
      );

export const createIcon = (displayName, attrs, nodes) => {
  const Icon = forwardRef(({ size = 24, color, secondaryColor, title, children, ...rest }, ref) =>
    h(
      'svg',
      {
        ref,
        xmlns: 'http://www.w3.org/2000/svg',
        width: size,
        height: size,
        ...attrs,
        ...(color ? { color } : null),
        ...(title ? { role: 'img' } : { 'aria-hidden': true }),
        ...rest,
      },
      title ? h('title', null, title) : null,
      ...nodes.map((n, i) => render(n, i, secondaryColor)),
      children,
    ),
  );
  Icon.displayName = displayName;
  return Icon;
};
`;

const TYPES_DTS = `import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  /** Width and height. Default: 24 */
  size?: number | string;
  /** Icon color. Single-color icons use currentColor, so they also follow the CSS text color. */
  color?: string;
  /** Color for the secondary layer of duo icons (defaults to the main color). */
  secondaryColor?: string;
  /** Accessible title. When omitted the icon is aria-hidden. */
  title?: string;
}

export type Icon = ForwardRefExoticComponent<IconProps & RefAttributes<SVGSVGElement>>;

export declare const createIcon: (displayName: string, attrs: object, nodes: unknown[]) => Icon;
`;

const VUE_CREATE_ICON_JS = `import { h } from 'vue';

const recolor = (a, c) => ({
  ...(a.fill !== 'none' ? { fill: c } : null),
  ...(a.stroke && a.stroke !== 'none' ? { stroke: c } : null),
});

const render = (n, secondary) =>
  typeof n === 'string'
    ? n
    : h(
        n[0],
        { ...n[1], ...(secondary && n[1]['data-color'] === 'color-2' ? recolor(n[1], secondary) : null) },
        n[2].map((c) => render(c, secondary)),
      );

export const createIcon = (displayName, attrs, nodes) => {
  // Functional component; attributes that aren't props (class, style, listeners, aria-*) fall through to <svg>.
  const Icon = (props, { slots }) =>
    h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        width: props.size ?? 24,
        height: props.size ?? 24,
        ...attrs,
        ...(props.color ? { color: props.color } : null),
        ...(props.title ? { role: 'img' } : { 'aria-hidden': 'true' }),
      },
      [
        ...(props.title ? [h('title', null, props.title)] : []),
        ...nodes.map((n) => render(n, props.secondaryColor)),
        ...(slots.default?.() ?? []),
      ],
    );
  Icon.displayName = displayName;
  Icon.props = {
    size: [Number, String],
    color: String,
    secondaryColor: String,
    title: String,
  };
  return Icon;
};
`;

const VUE_TYPES_DTS = `import type { FunctionalComponent } from 'vue';

export interface IconProps {
  /** Width and height. Default: 24 */
  size?: number | string;
  /** Icon color. Single-color icons use currentColor, so they also follow the CSS text color. */
  color?: string;
  /** Color for the secondary layer of duo icons (defaults to the main color). */
  secondaryColor?: string;
  /** Accessible title. When omitted the icon is aria-hidden. */
  title?: string;
}

export type Icon = FunctionalComponent<IconProps>;

export declare const createIcon: (displayName: string, attrs: object, nodes: unknown[]) => Icon;
`;

async function loadTags() {
  const file = path.join(iconsDir, 'tags.json');
  const raw = await readFile(file, 'utf8').catch(() => null);
  if (raw === null) return {};
  const tags = JSON.parse(raw);
  for (const [name, list] of Object.entries(tags)) {
    if (!Array.isArray(list) || list.some((t) => typeof t !== 'string')) {
      throw new Error(`icons/tags.json: "${name}" must be an array of strings`);
    }
  }
  return tags;
}

// One module per icon (tree-shakable) plus an index for the style.
async function writeComponents(distDir, icons, fw) {
  await mkdir(distDir, { recursive: true });
  await Promise.all(
    icons.map(([name, icon]) => {
      const component = componentName(name);
      return writeFile(
        path.join(distDir, `${component}.js`),
        `import { createIcon } from '../create-icon.js';\n\nexport default /*#__PURE__*/ createIcon(${JSON.stringify(component)}, ${JSON.stringify(fw.attrs(icon))}, ${JSON.stringify(fw.nodes(icon))});\n`,
      );
    }),
  );

  const exportsJs = icons.map(([name]) => `export { default as ${componentName(name)} } from './${componentName(name)}.js';`);
  await writeFile(path.join(distDir, 'index.js'), exportsJs.join('\n') + '\n');
  await writeFile(
    path.join(distDir, 'index.d.ts'),
    [
      `import type { Icon } from '../create-icon.js';`,
      `export type { Icon, IconProps } from '../create-icon.js';`,
      ``,
      ...icons.map(([name]) => `export declare const ${componentName(name)}: Icon;`),
      ``,
    ].join('\n'),
  );
}

async function build() {
  const started = Date.now();
  const tags = await loadTags();
  const styles = await subdirs(iconsDir);
  styles.sort((a, b) => (STYLE_ORDER.indexOf(a) + 1 || 99) - (STYLE_ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b));
  if (!styles.length) {
    console.error(`✖ No style folders found in ${iconsDir} (expected icons/<style>/<category>/<name>.svg)`);
    process.exit(1);
  }

  const errors = [];
  const byStyle = {}; // style -> Map(name -> built icon)
  const meta = new Map(); // name -> { name, component, category, styles }

  for (const style of styles) {
    if (!NAME_RE.test(style)) errors.push(`icons/${style}: style folder must be kebab-case`);
    byStyle[style] = new Map();
    for (const category of await subdirs(path.join(iconsDir, style))) {
      if (!NAME_RE.test(category)) errors.push(`icons/${style}/${category}: category folder must be kebab-case`);
      const dir = path.join(iconsDir, style, category);
      const files = (await readdir(dir)).filter((f) => f.toLowerCase().endsWith('.svg')).sort();
      for (const file of files) {
        const rel = `icons/${style}/${category}/${file}`;
        const name = file.slice(0, -4);
        if (!NAME_RE.test(name)) {
          errors.push(`${rel}: name must be kebab-case English (a-z, 0-9, "-")`);
          continue;
        }
        if (byStyle[style].has(name)) {
          errors.push(`${rel}: "${name}" already exists in ${style}/${byStyle[style].get(name).category}`);
          continue;
        }
        try {
          const built = processIcon(await readFile(path.join(dir, file), 'utf8'), rel, `${style}-${name}`);
          byStyle[style].set(name, { ...built, category });
          const m = meta.get(name) ?? { name, component: componentName(name), category, styles: [], tags: tags[name] ?? [] };
          if (m.category === UNCATEGORIZED) m.category = category;
          m.styles.push(style);
          meta.set(name, m);
        } catch (e) {
          errors.push(e.message);
        }
      }
    }
  }

  if (errors.length) {
    console.error(`\n✖ ${errors.length} problem(s):\n  - ${errors.slice(0, 50).join('\n  - ')}\n`);
    process.exit(1);
  }

  for (const dir of ['dist', 'svg', 'data']) await rm(path.join(pkgDir, dir), { recursive: true, force: true });
  await mkdir(path.join(pkgDir, 'data'), { recursive: true });

  const defaultStyle = styles.includes(DEFAULT_STYLE) ? DEFAULT_STYLE : styles[0];
  const frameworks = [
    { dir: 'dist', runtime: CREATE_ICON_JS, types: TYPES_DTS, attrs: (i) => i.attrs, nodes: (i) => i.nodes },
    { dir: 'dist/vue', runtime: VUE_CREATE_ICON_JS, types: VUE_TYPES_DTS, attrs: (i) => i.vueAttrs, nodes: (i) => i.vueNodes },
  ];

  for (const style of styles) {
    const icons = [...byStyle[style]].sort(([a], [b]) => a.localeCompare(b));
    const svgDir = path.join(pkgDir, 'svg', style);
    await mkdir(svgDir, { recursive: true });
    await Promise.all(icons.map(([name, icon]) => writeFile(path.join(svgDir, `${name}.svg`), icon.svg + '\n')));
    for (const fw of frameworks) await writeComponents(path.join(pkgDir, fw.dir, style), icons, fw);
    await writeFile(
      path.join(pkgDir, 'data', `${style}.json`),
      JSON.stringify(icons.map(([name, icon]) => [name, icon.category, icon.svg, tags[name] ?? []])),
    );
  }

  for (const fw of frameworks) {
    const root = path.join(pkgDir, fw.dir);
    await writeFile(path.join(root, 'create-icon.js'), fw.runtime);
    await writeFile(path.join(root, 'create-icon.d.ts'), fw.types);
    await writeFile(path.join(root, 'index.js'), `export * from './${defaultStyle}/index.js';\n`);
    await writeFile(
      path.join(root, 'index.d.ts'),
      `export * from './${defaultStyle}/index.js';\nexport type { Icon, IconProps } from './create-icon.js';\n`,
    );
  }

  const metaList = [...meta.values()].sort((a, b) => a.name.localeCompare(b.name));
  await writeFile(path.join(pkgDir, 'icons.json'), JSON.stringify(metaList) + '\n');
  await writeFile(
    path.join(pkgDir, 'data', 'meta.json'),
    JSON.stringify({ styles, defaultStyle, categories: [...new Set(metaList.map((m) => m.category))].sort() }),
  );

  const stale = Object.keys(tags).filter((n) => !meta.has(n));
  if (stale.length) console.warn(`⚠ icons/tags.json has tags for missing icons: ${stale.join(', ')}`);
  const untagged = metaList.filter((m) => !m.tags.length).length;
  if (untagged) console.warn(`⚠ ${untagged} icon(s) have no tags`);

  const counts = styles.map((s) => `${s}: ${byStyle[s].size}`).join(', ');
  console.log(`✔ Built ${metaList.length} icons (${counts}) in ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

build();
