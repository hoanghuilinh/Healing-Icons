/** "Arrow  left." -> ["arrow", "left"]: punctuation and spaces are ignored. */
export const searchTerms = (query: string) => query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

export type Searchable = { name: string; category: string; tags: readonly string[] };

// How well one term matches an icon; 0 = no match. Name matches outrank tag matches.
function termScore(term: string, icon: Searchable, nameParts: string[]) {
  if (icon.name === term) return 100;
  if (nameParts.includes(term)) return 60;
  if (nameParts.some((p) => p.startsWith(term))) return 40;
  if (icon.tags.includes(term)) return 30;
  if (icon.name.includes(term)) return 20;
  if (icon.tags.some((t) => t.startsWith(term))) return 15;
  if (icon.category.split("-").some((p) => p.startsWith(term))) return 10;
  return 0;
}

/**
 * Filters items to those matching every search term (in the name, tags or category)
 * and orders them by relevance. Returns the input unchanged for an empty query.
 */
export function rankIcons<T>(items: readonly T[], query: string, get: (item: T) => Searchable): T[] {
  const terms = searchTerms(query);
  if (!terms.length) return [...items];
  const exact = terms.join("-");

  const scored: { item: T; score: number; name: string }[] = [];
  for (const item of items) {
    const icon = get(item);
    const parts = icon.name.split("-");
    let score = icon.name === exact ? 200 : 0;
    for (const term of terms) {
      const s = termScore(term, icon, parts);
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
