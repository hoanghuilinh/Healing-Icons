// Defines <healing-icon>. Icons render once registered: import '@healing-icons/elements/<style>/<name>'
// (or use '@healing-icons/elements/lazy', which loads any icon on demand).
import { HealingIcon } from './element.js';

export { HealingIcon };
export { register } from './registry.js';

if (globalThis.customElements && !customElements.get('healing-icon')) {
  customElements.define('healing-icon', HealingIcon);
}
