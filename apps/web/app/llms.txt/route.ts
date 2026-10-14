// https://llmstxt.org index for AI assistants (prerendered: no request data is read).
import pkg from "healing-icons/package.json";
import { llmsTxt } from "@/lib/docs-markdown";
import { icons, styles } from "@/lib/icons";

export function GET() {
  return new Response(llmsTxt(icons.length, styles, pkg.version), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
