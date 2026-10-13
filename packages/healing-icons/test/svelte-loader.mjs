// Node module hook for the Svelte tests: compiles imported .svelte files for server rendering.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { compile } from 'svelte/compiler';

export async function load(url, context, next) {
  if (!url.endsWith('.svelte')) return next(url, context);
  const filename = fileURLToPath(url);
  const { js } = compile(await readFile(filename, 'utf8'), { filename, generate: 'server' });
  return { format: 'module', source: js.code, shortCircuit: true };
}
