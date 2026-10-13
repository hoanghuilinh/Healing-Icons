import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { readTags } from "@/lib/storage";
import { suggestTags, tagSuggestionsEnabled } from "@/lib/suggest-tags";
import { ICON_NAME_RE } from "@/lib/svg";

// Body: { name, category, svg? } -> { tags: string[] }
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  if (!tagSuggestionsEnabled()) {
    return NextResponse.json({ error: "Chưa cấu hình ANTHROPIC_API_KEY nên chưa gợi ý tag được" }, { status: 501 });
  }
  const body = await request.json().catch(() => null);
  const { name, category, svg } = body ?? {};
  if (typeof name !== "string" || !ICON_NAME_RE.test(name)) return NextResponse.json({ error: "Tên icon không hợp lệ" }, { status: 400 });
  if (typeof category !== "string") return NextResponse.json({ error: "Thiếu danh mục" }, { status: 400 });

  try {
    const tags = await suggestTags({ name, category, svg: typeof svg === "string" ? svg : undefined, existing: await readTags() });
    return NextResponse.json({ tags });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Claude đang quá tải, thử lại sau ít phút" }, { status: 429 });
    }
    if (e instanceof Anthropic.AuthenticationError) {
      return NextResponse.json({ error: "ANTHROPIC_API_KEY không hợp lệ" }, { status: 500 });
    }
    if (e instanceof Anthropic.APIError) {
      return NextResponse.json({ error: `Claude API lỗi ${e.status}: ${e.message}` }, { status: 502 });
    }
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
