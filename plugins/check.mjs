// CI check for the Claude Code plugin marketplace (.claude-plugin/marketplace.json + plugins/*):
// valid JSON, required fields, every plugin source exists, every skill has name + description.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(import.meta.url), '../..');
const errors = [];
const json = (file) => {
  try {
    return JSON.parse(readFileSync(path.join(root, file), 'utf8'));
  } catch (e) {
    errors.push(`${file}: ${e.message}`);
    return {};
  }
};

const market = json('.claude-plugin/marketplace.json');
if (!market.name || !market.owner?.name) errors.push('marketplace.json: needs name and owner.name');
for (const entry of market.plugins ?? []) {
  const dir = path.join(root, entry.source ?? '');
  if (!entry.name || !entry.source?.startsWith('./') || !existsSync(dir)) {
    errors.push(`marketplace.json: plugin "${entry.name}" needs a name and an existing ./source`);
    continue;
  }
  const rel = path.relative(root, dir).replaceAll('\\', '/');
  const manifest = json(`${rel}/.claude-plugin/plugin.json`);
  if (manifest.name !== entry.name) errors.push(`${rel}: plugin.json name must be "${entry.name}"`);
  for (const key of ['version', 'description']) if (!manifest[key]) errors.push(`${rel}: plugin.json needs ${key}`);
  if (!manifest.author?.name) errors.push(`${rel}: plugin.json needs author.name`);
  const skillsDir = path.join(dir, 'skills');
  for (const skill of existsSync(skillsDir) ? readdirSync(skillsDir) : []) {
    const text = readFileSync(path.join(skillsDir, skill, 'SKILL.md'), 'utf8');
    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    if (!new RegExp(`^name: ${skill}$`, 'm').test(front)) errors.push(`${rel}/skills/${skill}: frontmatter name must be "${skill}"`);
    if (!/^description: .{20,}/m.test(front)) errors.push(`${rel}/skills/${skill}: frontmatter needs a description`);
  }
}

if (errors.length) {
  console.error(`✖ ${errors.join('\n✖ ')}`);
  process.exit(1);
}
console.log(`✔ Claude Code marketplace: ${market.plugins.length} plugin(s)`);
