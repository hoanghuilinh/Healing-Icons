// Editor-independent logic of the extension (unit-tested in test/lib.test.js).

const BASE = 'https://healing-icons.vercel.app';

/** "arrow-left" -> "ArrowLeftIcon"; names starting with a digit become "Icon2fa" (same as the packages). */
function componentName(name) {
  const pascal = name
    .split('-')
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('');
  return /^\d/.test(pascal) ? `Icon${pascal}` : `${pascal}Icon`;
}

/** Rows from /data/<style>.json ([name, category, svg, tags]) -> icon objects. */
function parseRows(rows) {
  return rows.map(([name, category, svg, tags]) => ({ name, category, svg, tags, component: componentName(name) }));
}

/** Framework for a document: an explicit setting wins, otherwise the language and the project decide. */
function detectFramework(languageId, project = {}, setting = 'auto') {
  if (setting && setting !== 'auto') return setting;
  if (languageId === 'typescriptreact' || languageId === 'javascriptreact') return project.reactNative ? 'react-native' : 'react';
  if (languageId === 'vue') return 'vue';
  if (languageId === 'svelte') return 'svelte';
  if (languageId === 'html') return project.angular ? 'angular' : 'elements';
  return 'svg';
}

const PACKAGES = {
  react: '@healing-icons/react',
  'react-native': '@healing-icons/react-native',
  vue: '@healing-icons/vue',
  svelte: '@healing-icons/svelte',
  angular: '@healing-icons/angular',
  elements: '@healing-icons/elements',
};

/**
 * What to insert for an icon: `text` at the cursor, plus an `importLine` to add to the file
 * (empty when the framework needs none or the file can't take one).
 */
function snippet(framework, icon, style) {
  const pkg = PACKAGES[framework];
  const c = icon.component;
  switch (framework) {
    case 'react':
    case 'react-native':
    case 'vue':
      return { text: `<${c} />`, importLine: `import { ${c} } from "${pkg}/${style}";` };
    case 'svelte':
      return { text: `<${c} />`, importLine: `import ${c} from "${pkg}/${style}/${c}";` };
    case 'angular':
      // The icon also has to be a field of the component class; the import goes in the .ts file.
      return { text: `<healing-icon [icon]="${c}" />`, importLine: '' };
    case 'elements':
      return {
        text: `<healing-icon name="${icon.name}"${style === 'outline' ? '' : ` variant="${style}"`}></healing-icon>`,
        importLine: '',
      };
    default:
      return { text: icon.svg, importLine: '' };
  }
}

/**
 * Where to add an import line, or null when it is already there (or the file has no script block).
 * Returns { line, text } with `text` ending in a newline.
 */
function importEdit(source, importLine, framework) {
  if (!importLine || source.includes(importLine)) return null;
  const lines = source.split('\n');
  let start = 0;
  let end = lines.length;
  if (framework === 'vue' || framework === 'svelte') {
    // Inside the first <script> block (Vue: prefer <script setup>).
    const setup = framework === 'vue' ? lines.findIndex((l) => /^<script\b[^>]*\bsetup\b/.test(l)) : -1;
    const open = setup >= 0 ? setup : lines.findIndex((l) => /^<script\b/.test(l));
    if (open < 0) return null;
    start = open + 1;
    end = lines.findIndex((l, i) => i > open && /^<\/script>/.test(l));
    if (end < 0) return null;
  }
  // After the last import in that range, or at its top (after "use client" style directives).
  let line = start;
  for (let i = start; i < end; i++) {
    if (/^import\b/.test(lines[i])) line = i + 1;
    else if (line === start && /^\s*['"]use \w+['"];?\s*$/.test(lines[i])) line = i + 1;
  }
  const indent = framework === 'vue' || framework === 'svelte' ? (lines[start]?.match(/^\s*/)?.[0] ?? '') : '';
  return { line, text: `${indent}${importLine}\n` };
}

/** Plain-text search: every term must appear in the name, category or a tag. Name matches rank first. */
function search(icons, query) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return icons;
  const q = terms.join('-');
  return icons
    .filter((i) => terms.every((t) => i.name.includes(t) || i.category.includes(t) || i.tags.some((tag) => tag.includes(t))))
    .sort((a, b) => (b.name === q) - (a.name === q) || b.name.startsWith(q) - a.name.startsWith(q) || a.name.localeCompare(b.name));
}

/** SVG with a size and a fixed color (for previews outside a CSS context). */
function previewSvg(svg, size, color) {
  return svg.replace('<svg ', `<svg width="${size}" height="${size}" `).replace(/currentColor/g, color);
}

module.exports = { BASE, componentName, parseRows, detectFramework, snippet, importEdit, search, previewSvg };
