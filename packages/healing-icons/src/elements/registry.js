// Icon data shared by every <healing-icon>: "<style>/<name>" -> [attrs, nodes].
// Icon modules (@healing-icons/elements/<style>/<name>) register themselves on import;
// the lazy entry adds a loader that fetches unknown icons on demand.
const icons = new Map();
const pending = new Map();
const listeners = new Set();
let loader = null;

export const register = (style, name, icon) => {
  icons.set(`${style}/${name}`, icon);
  listeners.forEach((fn) => fn(style, name));
};

// Elements already on the page may have rendered before the loader was set: let them retry.
export const setLoader = (fn) => {
  loader = fn;
  listeners.forEach((listener) => listener());
};

export const onRegister = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

const SAFE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// The registered icon, or a promise for it when a loader is set (null when unknown).
export const getIcon = (style, name) => {
  const key = `${style}/${name}`;
  if (icons.has(key)) return icons.get(key);
  if (!loader || !SAFE.test(style) || !SAFE.test(name)) return null;
  if (!pending.has(key)) {
    pending.set(
      key,
      loader(style, name).then(
        (m) => {
          if (!icons.has(key)) register(style, name, m.default);
          return icons.get(key);
        },
        () => null,
      ),
    );
  }
  return pending.get(key);
};
