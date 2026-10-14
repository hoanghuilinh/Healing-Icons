// Icon search shared by the website, the CLI (npx healing-icons search) and anyone importing
// "healing-icons/search": every term must match the name, an alias, a tag or the category,
// directly, via a synonym (English + common Vietnamese) or with a small typo.

/**
 * "Arrow  left." -> ["arrow", "left"]: punctuation and spaces are ignored, Vietnamese
 * diacritics are folded ("nhà" -> "nha", "đ" -> "d").
 * @param {string} query
 */
export const searchTerms = (query) =>
  query
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

// Words people type -> words used in icon names and tags. Includes common Vietnamese
// (diacritics folded). Keep values to words that actually occur in the library.
/** @type {Record<string, string[]>} */
const SYNONYMS = {
  trash: ['delete', 'bin', 'remove'],
  delete: ['trash', 'bin', 'remove'],
  bin: ['trash', 'delete'],
  remove: ['delete', 'minus', 'trash'],
  home: ['house'],
  house: ['home'],
  settings: ['gear', 'cog', 'settings'],
  setting: ['gear', 'cog', 'settings'],
  gear: ['settings', 'cog'],
  cog: ['gear', 'settings'],
  user: ['person', 'profile', 'account', 'people'],
  person: ['user', 'profile'],
  profile: ['user', 'person', 'account'],
  account: ['user', 'profile'],
  people: ['users', 'user', 'group', 'team'],
  search: ['magnifier', 'find', 'zoom', 'loupe'],
  find: ['search', 'magnifier'],
  magnifier: ['search', 'zoom'],
  close: ['x', 'cross', 'xmark', 'cancel'],
  cancel: ['close', 'x', 'cross'],
  add: ['plus', 'new', 'create'],
  plus: ['add'],
  new: ['add', 'plus'],
  mail: ['email', 'envelope', 'inbox'],
  email: ['mail', 'envelope'],
  envelope: ['mail', 'email'],
  image: ['picture', 'photo', 'img'],
  picture: ['image', 'photo'],
  photo: ['image', 'picture', 'camera'],
  edit: ['pencil', 'pen', 'write'],
  pencil: ['edit', 'pen'],
  write: ['pencil', 'pen', 'edit'],
  chat: ['message', 'comment', 'bubble'],
  message: ['chat', 'comment', 'bubble'],
  comment: ['chat', 'message'],
  notification: ['bell', 'alert'],
  bell: ['notification', 'alert'],
  alert: ['warning', 'bell', 'notification'],
  warning: ['alert', 'danger', 'caution'],
  error: ['alert', 'warning', 'danger'],
  info: ['information'],
  calendar: ['date', 'schedule', 'event'],
  date: ['calendar'],
  time: ['clock', 'watch'],
  clock: ['time'],
  heart: ['love', 'like', 'favorite'],
  like: ['heart', 'thumb'],
  favorite: ['star', 'heart', 'bookmark'],
  favourite: ['star', 'heart', 'bookmark'],
  star: ['favorite', 'rating'],
  cart: ['shopping', 'basket', 'bag'],
  shop: ['cart', 'store', 'shopping', 'bag'],
  money: ['cash', 'dollar', 'coin', 'wallet'],
  pay: ['payment', 'card', 'wallet'],
  phone: ['call', 'mobile', 'smartphone'],
  call: ['phone'],
  lock: ['secure', 'security', 'padlock'],
  unlock: ['lock', 'open'],
  download: ['arrow', 'save'],
  upload: ['arrow', 'cloud'],
  share: ['send', 'export'],
  send: ['share', 'paper', 'plane'],
  link: ['chain', 'url'],
  location: ['pin', 'map', 'marker'],
  map: ['location', 'pin'],
  play: ['start', 'video'],
  music: ['note', 'audio', 'sound'],
  sound: ['volume', 'speaker', 'audio'],
  volume: ['sound', 'speaker'],
  menu: ['hamburger', 'list', 'bars'],
  file: ['document', 'page'],
  document: ['file', 'page'],
  folder: ['directory'],
  copy: ['duplicate', 'clipboard'],
  logout: ['exit', 'signout', 'leave'],
  login: ['signin', 'enter'],
  eye: ['view', 'show', 'visible'],
  hide: ['eye', 'invisible', 'hidden'],
  refresh: ['reload', 'sync', 'rotate'],
  sun: ['light', 'day', 'brightness'],
  moon: ['dark', 'night'],
  dark: ['moon', 'night'],
  // Vietnamese (diacritics folded)
  nha: ['house', 'home'],
  tim: ['heart', 'search'],
  xoa: ['delete', 'trash', 'remove'],
  them: ['add', 'plus'],
  sua: ['edit', 'pencil'],
  caidat: ['settings', 'gear'],
  nguoi: ['user', 'person'],
  thu: ['mail', 'envelope'],
  anh: ['image', 'photo', 'picture'],
  lich: ['calendar'],
  gio: ['clock', 'time'],
  dongho: ['clock', 'watch'],
  tien: ['money', 'cash', 'coin'],
  giohang: ['cart'],
  dienthoai: ['phone', 'mobile'],
  khoa: ['lock', 'key'],
  chiase: ['share'],
  tai: ['download'],
  nhac: ['music'],
  ban: ['map'],
  bando: ['map'],
  sao: ['star'],
  chuong: ['bell', 'notification'],
  canhbao: ['warning', 'alert'],
  tinnhan: ['message', 'chat'],
  maytinh: ['computer', 'laptop', 'desktop'],
  mat: ['eye'],
  mattroi: ['sun'],
  mattrang: ['moon'],
  xe: ['car', 'vehicle'],
  sach: ['book'],
  den: ['light', 'lamp', 'bulb'],
};

// --- Typo tolerance -------------------------------------------------------

/** Optimal string alignment distance (Levenshtein + adjacent transpositions), capped. */
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2 = new Array(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev2[j] = prev[j];
    prev = cur;
  }
  return prev[b.length];
}

const maxTypos = (term) => (term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0);

// Vocabulary (name parts + tags) per item list, built once.
const vocabCache = new WeakMap();
function vocabulary(items, get) {
  let vocab = vocabCache.get(items);
  if (!vocab) {
    const words = new Set();
    for (const item of items) {
      const icon = get(item);
      for (const p of icon.name.split('-')) if (p.length > 2) words.add(p);
      for (const t of icon.tags) for (const w of t.split(/[^a-z0-9]+/)) if (w.length > 2) words.add(w);
    }
    vocab = [...words];
    vocabCache.set(items, vocab);
  }
  return vocab;
}

// How well one term matches an icon; 0 = no match. Name matches outrank alias and tag matches,
// direct matches outrank synonyms, synonyms outrank typo corrections.
function termScore(t, icon, nameParts, aliasParts) {
  const { term } = t;
  if (icon.name === term) return 100;
  if (nameParts.includes(term)) return 60;
  if (aliasParts.includes(term)) return 45;
  if (nameParts.some((p) => p.startsWith(term))) return 40;
  if (icon.tags.includes(term)) return 30;
  if (t.synonyms.size && nameParts.some((p) => t.synonyms.has(p))) return 25;
  if (icon.tags.some((tag) => tag.startsWith(term))) return 15;
  if (t.synonyms.size && icon.tags.some((tag) => t.synonyms.has(tag))) return 14;
  // A typo of a whole word ("hart") beats the term hiding inside another word ("c-hart").
  if (t.typos.size && nameParts.some((p) => t.typos.has(p))) return 12;
  if (icon.category.split('-').some((p) => p.startsWith(term))) return 10;
  if (icon.name.includes(term)) return 9;
  if (t.typos.size && icon.tags.some((tag) => t.typos.has(tag))) return 8;
  return 0;
}

/**
 * Filters items to those matching every search term (in the name, aliases, tags or category,
 * via a synonym, or with a small typo) and orders them by relevance. Returns the input
 * unchanged for an empty query.
 * @template T
 * @param {readonly T[]} items
 * @param {string} query
 * @param {(item: T) => import('./search.js').Searchable} get
 * @returns {T[]}
 */
export function rankIcons(items, query, get) {
  let terms = searchTerms(query);
  if (!terms.length) return [...items];
  // Vietnamese compounds ("cai dat", "dien thoai") are looked up as one word.
  const joined = terms.join('');
  if (terms.length > 1 && SYNONYMS[joined]) terms = [joined];
  const exact = terms.join('-');

  const vocab = vocabulary(items, get);
  const infos = terms.map((term) => {
    const synonyms = new Set(SYNONYMS[term] ?? []);
    const max = maxTypos(term);
    const typos = new Set();
    // Typo candidates keep the first letter: people rarely mistype it ("hart" -> heart, not chart).
    if (max) for (const w of vocab) if (w !== term && w[0] === term[0] && editDistance(term, w, max) <= max) typos.add(w);
    return { term, synonyms, typos };
  });

  const scored = [];
  for (const item of items) {
    const icon = get(item);
    const parts = icon.name.split('-');
    const aliases = icon.aliases ?? [];
    const aliasParts = aliases.flatMap((a) => a.split('-'));
    // An old (renamed) name typed in full finds the icon right after an exact name match.
    let score = icon.name === exact ? 200 : aliases.includes(exact) ? 150 : 0;
    for (const info of infos) {
      const s = termScore(info, icon, parts, aliasParts);
      if (!s) {
        score = -1;
        break;
      }
      score += s;
    }
    if (score > 0) scored.push({ item, score, name: icon.name });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.name.length - b.name.length || a.name.localeCompare(b.name))
    .map((s) => s.item);
}
