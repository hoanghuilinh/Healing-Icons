// Builds the packages from /icons/<style>/<category>/<name>.svg
//
//   healing-icons (this package)
//     svg/<style>/<name>.svg       optimized SVG files
//     icons.json                   metadata: name, component, category, styles, tags
//     dist/index.js, names.d.ts    style list + IconName / IconStyle types
//     dist/sprite.js               createSprite(), used by bin/healing-icons.js (npx healing-icons sprite …) and the website
//     dist/search.js               rankIcons(): the website's search, also behind npx healing-icons search
//     dist/animations.css          hi-spin, hi-beat, … classes (also copied into every component package)
//     data/<style>.json            [name, category, svg, tags][] for the website (not published)
//   @healing-icons/react, /vue, /svelte, /react-native, /angular (folders ../react, ../vue, …)
//     dist/<style>/<Component>.js  one component per file (tree-shakable; .svelte for Svelte, icon data for Angular)
//     dist/<style>/index.js(.d.ts) entry per style: import { HeartIcon } from "@healing-icons/react/fill"
//     dist/index.js(.d.ts)         default style (outline)
//     dist/dynamic*.js             <DynamicIcon name="…">
//   @healing-icons/elements (../elements)
//     dist/<style>/<name>.js       icon data; importing it registers the icon for <healing-icon>
//     dist/index.js, lazy.js       the custom element (lazy.js loads unknown icons on demand, for CDNs)
//
// Search tags live in icons/tags.json: { "<name>": ["tag", ...] }, shared by all styles.
// Renamed icons: icons/aliases.json { "<old-name>": "<new-name>" } (deprecated re-exports under the old name).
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

// Runtime + types live in src/<framework>/ and are copied next to the generated icons.
const srcDir = path.join(pkgDir, "src");
const readSrc = (file) => readFile(path.join(srcDir, file), "utf8");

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

// Renamed icons keep working under their old name: icons/aliases.json { "<old-name>": "<new-name>" }.
// Each alias gets deprecated re-exports in every package and a copy of the SVG.
async function loadAliases() {
  const raw = await readFile(path.join(iconsDir, 'aliases.json'), 'utf8').catch(() => null);
  if (raw === null) return {};
  const aliases = JSON.parse(raw);
  for (const [from, to] of Object.entries(aliases)) {
    if (!NAME_RE.test(from) || typeof to !== 'string' || !NAME_RE.test(to)) {
      throw new Error(`icons/aliases.json: "${from}": "${to}" must map a kebab-case name to another`);
    }
  }
  return aliases;
}

// writeFile with at most 64 files open: the packages hold ~100k files, written concurrently.
let writing = 0;
const waiting = [];
async function write(file, data) {
  if (writing >= 64) await new Promise((resolve) => waiting.push(resolve));
  writing++;
  try {
    await writeFile(file, data);
  } finally {
    writing--;
    waiting.shift()?.();
  }
}

// JSON that is also safe inside a <script> block.
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

// Per-icon module bodies.
const createIconModule = (component, attrs, nodes) =>
  `import { createIcon } from '../create-icon.js';\n\nexport default /*#__PURE__*/ createIcon(${JSON.stringify(component)}, ${json(attrs)}, ${json(nodes)});\n`;
const svelteModule = (attrs, nodes) =>
  `<script>\n  import Icon from '../Icon.svelte';\n\n  const attrs = ${json(attrs)};\n  const nodes = ${json(nodes)};\n  let props = $props();\n</script>\n\n<Icon {...props} {attrs} {nodes} />\n`;

// Alias module: the old component name re-exports the renamed icon.
const aliasModule = (fw, target) =>
  fw.ext === 'svelte'
    ? `<script>\n  import Icon from './${target}.svelte';\n\n  let props = $props();\n</script>\n\n<Icon {...props} />\n`
    : `export { default } from './${target}.${fw.ext}';\n`;

// One module per icon (tree-shakable) plus an index for the style.
// `aliases` are [old name, new name] pairs whose new name exists in this style.
async function writeComponents(distDir, icons, fw, aliases) {
  await mkdir(distDir, { recursive: true });
  await Promise.all([
    ...icons.map(([name, icon]) => {
      const component = componentName(name);
      return write(path.join(distDir, `${component}.${fw.ext}`), fw.module(component, icon));
    }),
    ...aliases.map(([from, to]) => write(path.join(distDir, `${componentName(from)}.${fw.ext}`), aliasModule(fw, componentName(to)))),
  ]);

  const exportsJs = [
    ...icons.map(([name]) => `export { default as ${componentName(name)} } from './${componentName(name)}.${fw.ext}';`),
    ...aliases.map(([from, to]) => `export { default as ${componentName(from)} } from './${componentName(to)}.${fw.ext}';`),
  ];
  await writeFile(path.join(distDir, 'index.js'), exportsJs.join('\n') + '\n');
  await writeFile(
    path.join(distDir, 'index.d.ts'),
    [
      `import type { Icon } from '../${fw.types}.js';`,
      `export type { Icon, IconProps } from '../${fw.types}.js';`,
      ``,
      ...icons.map(([name]) => `export declare const ${componentName(name)}: Icon;`),
      ...aliases.map(
        ([from, to]) => `/** @deprecated Renamed to ${componentName(to)} ("${to}"). */\nexport declare const ${componentName(from)}: Icon;`,
      ),
      ``,
    ].join('\n'),
  );
}

async function build() {
  const started = Date.now();
  const tags = await loadTags();
  const aliases = await loadAliases();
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

  for (const [from, to] of Object.entries(aliases)) {
    if (meta.has(from)) errors.push(`icons/aliases.json: "${from}" is still an icon; remove the alias or the icon`);
    else if (!meta.has(to)) errors.push(`icons/aliases.json: "${from}" points to "${to}", which doesn't exist`);
    else (meta.get(to).aliases ??= []).push(from);
  }
  const aliasesIn = (style) => Object.entries(aliases).filter(([, to]) => byStyle[style].has(to)).sort(([a], [b]) => a.localeCompare(b));

  if (errors.length) {
    console.error(`\n✖ ${errors.length} problem(s):\n  - ${errors.slice(0, 50).join('\n  - ')}\n`);
    process.exit(1);
  }

  // `--only=react,vue` builds just those component packages (the website only needs react).
  const only = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length).split(',');
  const wanted = (pkg) => !only || only.includes(path.basename(pkg));

  // Component packages. `runtime` files are copied from src/<src>/; `types` is the module exporting Icon / IconProps.
  const frameworks = [
    {
      pkg: '../react',
      src: 'react',
      ext: 'js',
      types: 'create-icon',
      runtime: ['create-icon.js', 'create-icon.d.ts', 'dynamic.js', 'dynamic.d.ts', 'provider.js', 'provider.d.ts'],
      module: (component, i) => createIconModule(component, i.attrs, i.nodes),
      index: [`export { HealingIconsProvider } from './provider.js';`],
      indexTypes: [`export { HealingIconsProvider, type IconDefaults } from './provider.js';`],
    },
    {
      pkg: '../vue',
      src: 'vue',
      ext: 'js',
      types: 'create-icon',
      runtime: ['create-icon.js', 'create-icon.d.ts', 'dynamic.js', 'dynamic.d.ts'],
      module: (component, i) => createIconModule(component, i.vueAttrs, i.vueNodes),
      index: [`export { createHealingIcons } from './create-icon.js';`],
      indexTypes: [`export { createHealingIcons, type IconDefaults } from './create-icon.js';`],
    },
    {
      pkg: '../svelte',
      src: 'svelte',
      ext: 'svelte',
      types: 'types',
      runtime: ['Icon.svelte', 'DynamicIcon.svelte', 'types.d.ts', 'dynamic.js', 'dynamic.d.ts'],
      module: (_, i) => svelteModule(i.vueAttrs, i.vueNodes),
    },
    {
      // Same camelCased nodes as React, rendered with react-native-svg; DynamicIcon is React's.
      pkg: '../react-native',
      src: 'react-native',
      ext: 'js',
      types: 'create-icon',
      runtime: [
        'create-icon.js',
        'create-icon.d.ts',
        ['react/dynamic.js', 'dynamic.js'],
        'dynamic.d.ts',
        ['react/provider.js', 'provider.js'],
        ['react/provider.d.ts', 'provider.d.ts'],
      ],
      module: (component, i) => createIconModule(component, i.attrs, i.nodes),
      index: [`export { HealingIconsProvider } from './provider.js';`],
      indexTypes: [`export { HealingIconsProvider, type IconDefaults } from './provider.js';`],
    },
    {
      // Icons are plain data for <healing-icon [icon]>; healing-icon.js is compiled by scripts/compile-angular.mjs.
      pkg: '../angular',
      src: 'angular',
      ext: 'js',
      types: 'types',
      runtime: ['healing-icon.js', 'healing-icon.d.ts', 'types.d.ts', 'dynamic.js', 'dynamic.d.ts'],
      module: (_, i) => `export default [${json(i.vueAttrs)}, ${json(i.vueNodes)}];\n`,
      index: [`export { HealingIcon } from './healing-icon.js';`],
      indexTypes: [`export { HealingIcon, type IconData } from './healing-icon.js';`],
    },
  ].filter((fw) => wanted(fw.pkg));

  const withElements = wanted('../elements');
  const elementsDist = path.join(pkgDir, '../elements/dist');
  const outDirs = [...frameworks.map((fw) => `${fw.pkg}/dist`), ...(withElements ? ['../elements/dist'] : [])];
  for (const dir of ['dist', 'svg', 'data', ...outDirs]) {
    await rm(path.join(pkgDir, dir), { recursive: true, force: true });
  }
  await mkdir(path.join(pkgDir, 'data'), { recursive: true });

  const defaultStyle = styles.includes(DEFAULT_STYLE) ? DEFAULT_STYLE : styles[0];

  const writeStarted = Date.now();
  for (const style of styles) {
    const icons = [...byStyle[style]].sort(([a], [b]) => a.localeCompare(b));
    const styleAliases = aliasesIn(style);
    const svgDir = path.join(pkgDir, 'svg', style);
    const writeSvgs = async () => {
      await mkdir(svgDir, { recursive: true });
      await Promise.all([
        ...icons.map(([name, icon]) => write(path.join(svgDir, `${name}.svg`), icon.svg + '\n')),
        ...styleAliases.map(([from, to]) => write(path.join(svgDir, `${from}.svg`), byStyle[style].get(to).svg + '\n')),
      ]);
    };
    // @healing-icons/elements: one data module per icon, named like the SVG; importing it registers the icon.
    const writeElements = async () => {
      await mkdir(path.join(elementsDist, style), { recursive: true });
      await Promise.all(
        icons.map(([name, icon]) =>
          write(
            path.join(elementsDist, style, `${name}.js`),
            `import { register } from '../registry.js';\n\nconst icon = [${json(icon.vueAttrs)}, ${json(icon.vueNodes)}];\nregister(${JSON.stringify(style)}, ${JSON.stringify(name)}, icon);\nexport default icon;\n`,
          ),
        ),
      );
      await Promise.all(
        styleAliases.map(([from, to]) =>
          write(
            path.join(elementsDist, style, `${from}.js`),
            `// Deprecated: renamed to "${to}".\nimport { register } from '../registry.js';\nimport icon from './${to}.js';\n\nregister(${JSON.stringify(style)}, ${JSON.stringify(from)}, icon);\nexport default icon;\n`,
          ),
        ),
      );
    };
    // Packages are independent, so their files are written concurrently.
    await Promise.all([
      writeSvgs(),
      withElements && writeElements(),
      ...frameworks.map((fw) => writeComponents(path.join(pkgDir, fw.pkg, 'dist', style), icons, fw, styleAliases)),
      writeFile(
        path.join(pkgDir, 'data', `${style}.json`),
        // A 5th element lists old names, only for renamed icons.
        JSON.stringify(
          icons.map(([name, icon]) => {
            const row = [name, icon.category, icon.svg, tags[name] ?? []];
            return meta.get(name).aliases ? [...row, meta.get(name).aliases] : row;
          }),
        ),
      ),
    ]);
  }
  console.log(`  files written in ${((Date.now() - writeStarted) / 1000).toFixed(1)}s`);

  const metaList = [...meta.values()].sort((a, b) => a.name.localeCompare(b.name));
  // Icon font code points (icons/codepoints.json, kept by packages/font); icons added since the last
  // release don't have one yet.
  const codepoints = JSON.parse(await readFile(path.join(iconsDir, 'codepoints.json'), 'utf8').catch(() => '{}'));
  for (const m of metaList) if (codepoints[m.name]) m.codepoint = codepoints[m.name];

  // IconName / IconStyle unions (types only), shipped in every package.
  const namesDts = [
    `export type IconStyle = ${styles.map((s) => JSON.stringify(s)).join(' | ')};`,
    `export type IconName =`,
    ...metaList.map((m) => `  | ${JSON.stringify(m.name)}`),
    // Old names of renamed icons still type-check (they render the new icon).
    ...Object.keys(aliases).sort().map((name) => `  | ${JSON.stringify(name)}`),
    `;`,
    ``,
  ].join('\n');
  await mkdir(path.join(pkgDir, 'dist'), { recursive: true });
  await writeFile(path.join(pkgDir, 'dist/names.d.ts'), namesDts);
  await writeFile(path.join(pkgDir, 'dist/index.js'), `export const styles = ${JSON.stringify(styles)};\n`);
  for (const file of ['sprite.js', 'sprite.d.ts', 'search.js', 'search.d.ts', 'animations.css']) {
    await writeFile(path.join(pkgDir, 'dist', file), await readSrc(file));
  }
  await writeFile(
    path.join(pkgDir, 'dist/index.d.ts'),
    `import type { IconStyle } from './names.js';\n\nexport type { IconName, IconStyle } from './names.js';\nexport declare const styles: IconStyle[];\n`,
  );

  // Lazy loaders for <DynamicIcon>, two levels so the entry stays tiny:
  //   dynamic-imports.js           { style: () => import('./dynamic-imports/<style>.js') }
  //   dynamic-imports/<style>.js   { name: () => import('../<style>/<Component>.js') }
  // Explicit maps (not template-literal imports) so every bundler can resolve them.
  const dynamicIndex =
    `export const imports = {\n` +
    styles.map((style) => `  ${JSON.stringify(style)}: () => import('./dynamic-imports/${style}.js'),`).join('\n') +
    `\n};\n`;
  const dynamicStyleMap = (style, ext) =>
    `export const icons = {\n` +
    [...[...byStyle[style].keys()].map((name) => [name, name]), ...aliasesIn(style)]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, target]) => `  ${JSON.stringify(name)}: () => import('../${style}/${componentName(target)}.${ext}'),`)
      .join('\n') +
    `\n};\n`;

  for (const fw of frameworks) {
    const root = path.join(pkgDir, fw.pkg, 'dist');
    await writeFile(path.join(root, 'names.d.ts'), namesDts);
    // Entries are file names in src/<fw.src>/, or [path in src/, output name] to share a file.
    for (const file of fw.runtime) {
      const [from, to] = Array.isArray(file) ? file : [`${fw.src}/${file}`, file];
      await writeFile(path.join(root, to), await readSrc(from));
    }
    await writeFile(path.join(root, 'dynamic-imports.js'), dynamicIndex);
    // Same stylesheet as healing-icons/animations.css, so component users needn't install the core package.
    await writeFile(path.join(root, 'animations.css'), await readSrc('animations.css'));
    await mkdir(path.join(root, 'dynamic-imports'), { recursive: true });
    for (const style of styles) await writeFile(path.join(root, 'dynamic-imports', `${style}.js`), dynamicStyleMap(style, fw.ext));
    // Types for deep imports: import HeartIcon from "@healing-icons/react/outline/HeartIcon".
    await writeFile(
      path.join(root, 'icon-module.d.ts'),
      `import type { Icon } from './${fw.types}.js';\n\ndeclare const icon: Icon;\nexport default icon;\n`,
    );
    await writeFile(path.join(root, 'index.js'), [`export * from './${defaultStyle}/index.js';`, ...(fw.index ?? []), ''].join('\n'));
    await writeFile(
      path.join(root, 'index.d.ts'),
      `export * from './${defaultStyle}/index.js';\n` +
        (fw.indexTypes ?? []).map((line) => line + '\n').join('') +
        `export type { Icon, IconProps } from './${fw.types}.js';\n` +
        `export type { IconName, IconStyle } from './names.js';\n`,
    );
    // The changelog is shared by all three packages.
    await writeFile(path.join(pkgDir, fw.pkg, 'CHANGELOG.md'), await readFile(path.join(pkgDir, 'CHANGELOG.md')));
  }

  if (withElements) {
    await writeFile(path.join(elementsDist, 'names.d.ts'), namesDts);
    for (const file of ['registry.js', 'element.js', 'index.js', 'index.d.ts', 'lazy.js', 'lazy.d.ts']) {
      await writeFile(path.join(elementsDist, file), await readSrc(`elements/${file}`));
    }
    await writeFile(path.join(elementsDist, 'animations.css'), await readSrc('animations.css'));
    await writeFile(
      path.join(elementsDist, 'icon-module.d.ts'),
      `import type { IconData } from './index.js';\n\ndeclare const icon: IconData;\nexport default icon;\n`,
    );
    await writeFile(path.join(pkgDir, '../elements/CHANGELOG.md'), await readFile(path.join(pkgDir, 'CHANGELOG.md')));
  }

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
