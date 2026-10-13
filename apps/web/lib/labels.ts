// Display labels shared by server and client components.

export const titleCase = (s: string) => s.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

const ACRONYMS = new Set(["ai", "ar", "vr", "ui", "ux", "3d", "tv"]);

/** "animals-nature" -> "Animals & Nature", "ar-vr" -> "AR & VR" (category folders are word pairs). */
export function categoryLabel(name: string) {
  if (name === "no-category") return "Uncategorized";
  const words = name.split("-").map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)));
  return words.length === 2 ? words.join(" & ") : words.join(" ");
}

