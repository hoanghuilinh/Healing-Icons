import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { commitChanges, filePath, listIcons, storageMode } from "@/lib/storage";
import { ICON_NAME_RE, validateSvg } from "@/lib/svg";

const unauthorized = () => NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
const bad = (error: string, extra?: object) => NextResponse.json({ error, ...extra }, { status: 400 });
const fail = (e: unknown) => NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const summary = (names: string[]) => (names.length <= 5 ? names.join(", ") : `${names.length} icons`);

export async function GET() {
  if (!(await isAdmin())) return unauthorized();
  try {
    return NextResponse.json({ mode: storageMode(), files: await listIcons() });
  } catch (e) {
    return fail(e);
  }
}

// Body: { style, category, icons: { name, svg }[], overwrite?: boolean }
export async function POST(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = await request.json().catch(() => null);
  const { style, category } = body ?? {};
  const items: { name: string; svg: string }[] = Array.isArray(body?.icons) ? body.icons : [];
  if (typeof style !== "string" || !ICON_NAME_RE.test(style)) return bad("Style không hợp lệ");
  if (typeof category !== "string" || !ICON_NAME_RE.test(category)) return bad("Danh mục phải là kebab-case tiếng Anh");
  if (!items.length) return bad("Không có icon nào");

  const errors: string[] = [];
  const files: Record<string, string> = {};
  for (const { name, svg } of items) {
    if (typeof name !== "string" || !ICON_NAME_RE.test(name)) errors.push(`"${name}": tên phải là kebab-case tiếng Anh`);
    else if (typeof svg !== "string") errors.push(`${name}: thiếu nội dung SVG`);
    else if (files[name]) errors.push(`${name}: bị trùng tên trong lần tải lên`);
    else {
      const err = validateSvg(svg);
      if (err) errors.push(`${name}: ${err}`);
      else files[name] = svg;
    }
  }
  if (errors.length) return bad(errors.join("\n"));

  try {
    const existing = new Map(
      (await listIcons()).filter((f) => f.style === style).map((f) => [f.name, f] as const),
    );
    const dup = Object.keys(files).filter((n) => existing.has(n));
    if (dup.length && !body.overwrite) {
      return NextResponse.json({ error: `Đã tồn tại trong ${style}: ${dup.join(", ")}`, duplicates: dup }, { status: 409 });
    }
    const add = Object.fromEntries(
      Object.entries(files).map(([name, svg]) => [filePath({ style, category, name }), svg]),
    );
    // Overwriting an icon that lives in another category moves it.
    const remove = dup.map((n) => existing.get(n)!).filter((f) => f.category !== category).map(filePath);
    const names = Object.keys(files);
    await commitChanges(`icons(${style}): add/update ${summary(names)}`, add, remove);
    return NextResponse.json({ ok: true, saved: names });
  } catch (e) {
    return fail(e);
  }
}

// Body: { names: string[], styles?: string[] }  (all styles when omitted)
export async function DELETE(request: Request) {
  if (!(await isAdmin())) return unauthorized();
  const body = await request.json().catch(() => null);
  const names: string[] = Array.isArray(body?.names) ? body.names.filter((n: unknown) => typeof n === "string") : [];
  const styles: string[] | null = Array.isArray(body?.styles) ? body.styles : null;
  if (!names.length || names.some((n) => !ICON_NAME_RE.test(n))) return bad("Danh sách icon không hợp lệ");
  try {
    const wanted = new Set(names);
    const targets = (await listIcons()).filter((f) => wanted.has(f.name) && (!styles || styles.includes(f.style)));
    const deleted = [...new Set(targets.map((f) => f.name))];
    if (targets.length) await commitChanges(`icons: remove ${summary(deleted)}`, {}, targets.map(filePath));
    return NextResponse.json({ ok: true, deleted, files: targets.length });
  } catch (e) {
    return fail(e);
  }
}
