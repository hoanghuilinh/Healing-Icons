export type Searchable = {
  name: string;
  category: string;
  tags: readonly string[];
  /** Former names of a renamed icon (icons.json `aliases`). */
  aliases?: readonly string[];
};

/** "Arrow  left." -> ["arrow", "left"]; Vietnamese diacritics are folded ("nhà" -> "nha"). */
export declare function searchTerms(query: string): string[];

/**
 * Items matching every term of `query` (name, aliases, tags or category; synonyms and small
 * typos included), best first. An empty query returns the items unchanged.
 */
export declare function rankIcons<T>(items: readonly T[], query: string, get: (item: T) => Searchable): T[];
