// Copies the per-style icon data built by packages/healing-icons into public/data
// so the browser can load one style at a time.
//
// Files get a content hash in their name (outline.3f9a1c2b.json) so they can be cached
// forever (see vercel.json); lib/data-manifest.json maps style -> URL for the client.
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const webDir = path.resolve(fileURLToPath(import.meta.url), '../..');
const src = path.resolve(webDir, '../../packages/healing-icons/data');
const dest = path.join(webDir, 'public/data');

await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });

const manifest = {};
for (const file of (await readdir(src)).filter((f) => f.endsWith('.json'))) {
  const content = await readFile(path.join(src, file));
  const hash = createHash('sha256').update(content).digest('hex').slice(0, 10);
  const name = file.slice(0, -5);
  await writeFile(path.join(dest, `${name}.${hash}.json`), content);
  manifest[name] = `/data/${name}.${hash}.json`;
}

await writeFile(path.join(webDir, 'lib/data-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
// Same map, published for other tools (the Figma plugin); see vercel.json for its CORS headers.
await writeFile(path.join(webDir, 'public/data-manifest.json'), JSON.stringify(manifest) + '\n');
console.log(`✔ Copied icon data to public/data (${Object.keys(manifest).length} files, content-hashed)`);
