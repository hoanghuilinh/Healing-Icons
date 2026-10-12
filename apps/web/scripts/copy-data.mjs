// Copies the per-style icon data built by packages/healing-icons into public/data
// so the browser can load one style at a time.
import { cp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const webDir = path.resolve(fileURLToPath(import.meta.url), '../..');
const src = path.resolve(webDir, '../../packages/healing-icons/data');
const dest = path.join(webDir, 'public/data');

await rm(dest, { recursive: true, force: true });
await cp(src, dest, { recursive: true });
console.log('✔ Copied icon data to public/data');
