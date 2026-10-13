// <healing-dynamic-icon name="heart" variant="fill" />: gives the component the lazy per-style loaders.
import { imports } from './dynamic-imports.js';
import { ɵsetIconLoaders } from './healing-icon.js';

ɵsetIconLoaders(imports);

export { DynamicIcon } from './healing-icon.js';
