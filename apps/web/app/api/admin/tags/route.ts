import { NextResponse } from "next/server";
import { adminUser } from "@/lib/auth";
import { commitChanges, listIcons, readTags, TAGS_FILE } from "@/lib/storage";
import { ICON_NAME_RE } from "@/lib/svg";
import { formatTagFile, parseTags } from "@/lib/tags";

// Body: { name: string, tags: string | string[] } — replaces that icon's tags.
export async function PUT(request: Request) {
  const user = await adminUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const name = body?.name;
  if (typeof name !== "string" || !ICON_NAME_RE.test(name)) {
    return NextResponse.json({ error: "Tên icon không hợp lệ" }, { status: 400 });
  }
  try {
    if (!(await listIcons()).some((f) => f.name === name)) {
      return NextResponse.json({ error: `Không có icon "${name}"` }, { status: 404 });
    }
    const tags = await readTags();
    const next = parseTags(body?.tags ?? []);
    if (next.length) tags[name] = next;
    else delete tags[name];
    const result = await commitChanges(`tags: update ${name}`, { [TAGS_FILE]: formatTagFile(tags) }, [], { user });
    return NextResponse.json({ ok: true, ...result, name, tags: next });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
