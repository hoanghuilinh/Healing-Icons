// The llms.txt index followed by the whole documentation, in one file.
import pkg from "healing-icons/package.json";
import { docsMarkdown, llmsTxt } from "@/lib/docs-markdown";
import { icons, styles } from "@/lib/icons";

export function GET() {
  const body = `${llmsTxt(icons.length, styles, pkg.version)}\n---\n\n${docsMarkdown(icons.length, styles)}`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
