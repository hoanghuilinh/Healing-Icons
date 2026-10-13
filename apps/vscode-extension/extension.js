// Healing Icons for VS Code: search and insert icons, copy SVG, preview icons on hover.
const vscode = require('vscode');
const { BASE, detectFramework, importEdit, parseRows, previewSvg, snippet } = require('./lib');

const STYLES = ['outline', 'outline-duo', 'fill', 'glyph-duo'];
const DAY = 24 * 60 * 60 * 1000;
// Preview colors for light and dark themes (the icons use currentColor).
const LIGHT = '#424242';
const DARK = '#c5c5c5';

let context;
const loaded = new Map(); // style -> Promise<icon[]>

async function fetchJson(path) {
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`Couldn't load ${path} (${res.status})`);
  return res.json();
}

/** The data manifest, refreshed once a day. */
async function manifest() {
  const cached = context.globalState.get('manifest');
  if (cached && Date.now() - cached.at < DAY) return cached.value;
  try {
    const value = await fetchJson('/data-manifest.json');
    await context.globalState.update('manifest', { at: Date.now(), value });
    return value;
  } catch (e) {
    if (cached) return cached.value; // offline: keep using the last one
    throw e;
  }
}

/** Icons of a style. Downloaded once per release (the data files are content-hashed) and kept on disk. */
function icons(style) {
  if (!loaded.has(style)) {
    const promise = (async () => {
      const path = (await manifest())[style];
      const file = vscode.Uri.joinPath(context.globalStorageUri, path.replace(/^\//, ''));
      let rows;
      try {
        rows = JSON.parse(Buffer.from(await vscode.workspace.fs.readFile(file)).toString('utf8'));
      } catch {
        rows = await fetchJson(path);
        await vscode.workspace.fs.writeFile(file, Buffer.from(JSON.stringify(rows)));
      }
      return parseRows(rows);
    })();
    promise.catch(() => loaded.delete(style));
    loaded.set(style, promise);
  }
  return loaded.get(style);
}

/** Small SVG files for the picker (QuickPick icons must be files). */
async function previews(style, list) {
  const dir = vscode.Uri.joinPath(context.globalStorageUri, 'previews', style);
  const marker = vscode.Uri.joinPath(dir, `.${list.length}`);
  const uri = (icon, theme) => vscode.Uri.joinPath(dir, `${icon.name}-${theme}.svg`);
  try {
    await vscode.workspace.fs.stat(marker);
  } catch {
    await vscode.workspace.fs.createDirectory(dir);
    for (let i = 0; i < list.length; i += 200) {
      await Promise.all(
        list.slice(i, i + 200).flatMap((icon) => [
          vscode.workspace.fs.writeFile(uri(icon, 'light'), Buffer.from(previewSvg(icon.svg, 16, LIGHT))),
          vscode.workspace.fs.writeFile(uri(icon, 'dark'), Buffer.from(previewSvg(icon.svg, 16, DARK))),
        ]),
      );
    }
    await vscode.workspace.fs.writeFile(marker, new Uint8Array());
  }
  return (icon) => ({ light: uri(icon, 'light'), dark: uri(icon, 'dark') });
}

const config = () => vscode.workspace.getConfiguration('healingIcons');

/** Asks for an icon; the title button switches the style. Resolves to { icon, style } or undefined. */
async function pickIcon(title) {
  let style = config().get('defaultStyle', 'outline');
  const pick = vscode.window.createQuickPick();
  pick.matchOnDescription = true;
  pick.matchOnDetail = true;
  pick.placeholder = 'Search icons by name or tag';
  const styleButton = { iconPath: new vscode.ThemeIcon('symbol-color'), tooltip: 'Change style' };
  pick.buttons = [styleButton];

  const load = async () => {
    pick.title = `${title} (${style})`;
    pick.busy = true;
    try {
      const list = await icons(style);
      const iconPath = await previews(style, list);
      pick.items = list.map((icon) => ({
        label: icon.name,
        description: icon.component,
        detail: [icon.category, ...icon.tags].join(' · '),
        iconPath: iconPath(icon),
        icon,
      }));
    } catch (e) {
      vscode.window.showErrorMessage(`Healing Icons: ${e.message}`);
      pick.hide();
    } finally {
      pick.busy = false;
    }
  };

  return new Promise((resolve) => {
    pick.onDidTriggerButton(async () => {
      const next = await vscode.window.showQuickPick(STYLES, { placeHolder: 'Style' });
      if (next) style = next;
      pick.show();
      load();
    });
    pick.onDidAccept(() => {
      const item = pick.selectedItems[0];
      resolve(item && { icon: item.icon, style });
      pick.hide();
    });
    pick.onDidHide(() => {
      resolve(undefined);
      pick.dispose();
    });
    pick.show();
    load();
  });
}

let project;
/** What kind of project the workspace is (for "auto" framework detection). */
async function detectProject() {
  if (project) return project;
  const [pkgFiles, angular] = await Promise.all([
    vscode.workspace.findFiles('package.json', '**/node_modules/**', 1),
    vscode.workspace.findFiles('angular.json', '**/node_modules/**', 1),
  ]);
  let deps = {};
  try {
    const pkg = JSON.parse(Buffer.from(await vscode.workspace.fs.readFile(pkgFiles[0])).toString('utf8'));
    deps = { ...pkg.dependencies, ...pkg.devDependencies };
  } catch {
    // no package.json
  }
  project = { reactNative: 'react-native' in deps, angular: angular.length > 0 };
  return project;
}

async function insertIcon() {
  const editor = vscode.window.activeTextEditor;
  const picked = await pickIcon('Insert icon');
  if (!picked) return;
  if (!editor) {
    await vscode.env.clipboard.writeText(picked.icon.svg);
    vscode.window.showInformationMessage(`Copied the ${picked.icon.name} SVG.`);
    return;
  }
  const framework = detectFramework(editor.document.languageId, await detectProject(), config().get('framework', 'auto'));
  const { text, importLine } = snippet(framework, picked.icon, picked.style);
  const edit = importEdit(editor.document.getText(), importLine, framework);
  await editor.edit((b) => {
    editor.selections.forEach((sel) => b.replace(sel, text));
    if (edit) b.insert(new vscode.Position(edit.line, 0), edit.text);
  });
}

async function copySvg() {
  const picked = await pickIcon('Copy SVG');
  if (!picked) return;
  await vscode.env.clipboard.writeText(picked.icon.svg);
  vscode.window.showInformationMessage(`Copied the ${picked.icon.name} SVG (${picked.style}).`);
}

/** Hover on HeartIcon (components) or name="heart" (web component): shows the icon. */
const hoverProvider = {
  async provideHover(document, position) {
    const component = document.getWordRangeAtPosition(position, /\b(?:[A-Z][A-Za-z0-9]*Icon|Icon\d[A-Za-z0-9]*)\b/);
    const attribute = document.getWordRangeAtPosition(position, /name="[a-z0-9-]+"/);
    if (!component && !attribute) return;
    const source = document.getText();
    if (!source.includes('@healing-icons/') && !source.includes('healing-icon')) return;
    const word = document.getText(component ?? attribute);
    // Style from the import of that icon, else the default.
    const style =
      (component && source.match(new RegExp(`\\b${word}\\b[^;]*?from\\s+["']@healing-icons/[a-z-]+/(${STYLES.join('|')})\\b`))?.[1]) ||
      config().get('defaultStyle', 'outline');
    let list;
    try {
      list = await icons(style);
    } catch {
      return;
    }
    const icon = component ? list.find((i) => i.component === word) : list.find((i) => `name="${i.name}"` === word);
    if (!icon) return;
    const dataUri = `data:image/svg+xml;base64,${Buffer.from(previewSvg(icon.svg, 48, '#888888')).toString('base64')}`;
    const md = new vscode.MarkdownString(`![${icon.name}](${dataUri})\n\n**${icon.name}** · ${style} · ${icon.category}\n\n${icon.tags.join(', ')}`);
    return new vscode.Hover(md, component ?? attribute);
  },
};

function activate(ctx) {
  context = ctx;
  ctx.subscriptions.push(
    vscode.commands.registerCommand('healingIcons.insert', insertIcon),
    vscode.commands.registerCommand('healingIcons.copySvg', copySvg),
    vscode.languages.registerHoverProvider(
      ['typescriptreact', 'javascriptreact', 'typescript', 'javascript', 'vue', 'svelte', 'html'].map((language) => ({ language })),
      hoverProvider,
    ),
    vscode.workspace.onDidChangeWorkspaceFolders(() => (project = undefined)),
  );
}

module.exports = { activate, deactivate() {} };
