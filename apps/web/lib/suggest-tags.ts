// Tag suggestions for the admin, by Claude. Needs ANTHROPIC_API_KEY (Vercel env).
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { parseTags, type TagMap } from "./tags";

const TagsSchema = z.object({
  tags: z.array(z.string()).describe("6-10 lowercase English search tags"),
});

const SYSTEM = `You write search tags for an icon library. People search with the words they have in mind,
so give the words someone would type to find this icon: what it depicts, what it is used for in a UI,
and close synonyms. Use lowercase English, one or two words per tag, no punctuation. Do not repeat the
icon name's own words or the category name. Prefer tags already used in the library when they fit.`;

/** The most frequent tags in the library, so suggestions reuse the existing vocabulary. */
function vocabulary(tags: TagMap, limit = 150) {
  const counts = new Map<string, number>();
  for (const list of Object.values(tags)) for (const t of list) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([t]) => t);
}

export const tagSuggestionsEnabled = () => !!process.env.ANTHROPIC_API_KEY;

export async function suggestTags(input: { name: string; category: string; svg?: string; existing: TagMap }) {
  const client = new Anthropic();
  const svg = input.svg && input.svg.length < 20_000 ? input.svg : undefined;
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 2000,
    // A short labeling task: low effort keeps it fast.
    output_config: { effort: "low", format: betaZodOutputFormat(TagsSchema) },
    // If the request is declined by a safety classifier, re-run it on Anthropic's recommended fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          `Icon name: ${input.name}`,
          `Category: ${input.category}`,
          `Tags already used in the library: ${vocabulary(input.existing).join(", ")}`,
          svg ? `SVG markup:\n${svg}` : "",
          "Suggest 6-10 tags.",
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("Claude không gợi ý được tag cho icon này");
  }
  const nameWords = new Set(input.name.split("-"));
  return parseTags(response.parsed_output.tags)
    .filter((t) => !nameWords.has(t))
    .slice(0, 10);
}
