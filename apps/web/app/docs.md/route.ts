// /docs as markdown, for AI assistants and anyone who wants the docs as text.
import { docsMarkdown } from "@/lib/docs-markdown";
import { icons, styles } from "@/lib/icons";

export function GET() {
  return new Response(docsMarkdown(icons.length, styles), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
