// Search tags, stored in icons/tags.json as { "<icon-name>": ["tag", ...] } and shared by all styles.

export type TagMap = Record<string, string[]>;

export const MAX_TAGS = 40;

/** "Money, Cash ,  hand-held!" -> ["money", "cash", "hand-held"] */
export function parseTags(input: string | string[]): string[] {
  const list = Array.isArray(input) ? input : input.split(",");
  const cleaned = list
    .map((t) =>
      String(t)
        .toLowerCase()
        .replace(/[^a-z0-9 -]+/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean);
  return [...new Set(cleaned)].slice(0, MAX_TAGS);
}

/** One icon per line, sorted, so git diffs stay readable. */
export function formatTagFile(tags: TagMap) {
  const names = Object.keys(tags)
    .filter((n) => tags[n].length)
    .sort();
  return `{\n${names.map((n) => `  ${JSON.stringify(n)}: ${JSON.stringify(tags[n])}`).join(",\n")}\n}\n`;
}
