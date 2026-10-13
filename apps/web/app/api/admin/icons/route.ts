import { NextResponse } from "next/server";
import { adminUser } from "@/lib/auth";
import {
  commitChanges,
  filePath,
  listIcons,
  listPendingChanges,
  readTags,
  storageMode,
  TAGS_FILE,
  type ChangeResult,
  type FileMove,
} from "@/lib/storage";
import { ICON_NAME_RE } from "@/lib/svg";
import { lintSvg } from "@/lib/svg-lint";
import { formatTagFile, parseTags } from "@/lib/tags";

const unauthorized = () => NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
const bad = (error: string, extra?: object) => NextResponse.json({ error, ...extra }, { status: 400 });
const fail = (e: unknown) => NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
const summary = (names: string[]) => (names.length <= 5 ? names.join(", ") : `${names.length} icons`);
const done = (result: ChangeResult, extra: object) => NextResponse.json({ ok: true, ...result, ...extra });

export async function GET() {
  const user = await adminUser();
  if (!user) return unauthorized();
  try {
    const [files, tags, pending] = await Promise.all([listIcons(), readTags(), listPendingChanges().catch(() => [])]);
    return NextResponse.json({ mode: storageMode(), files, tags, pending, user });
  } catch (e) {
    return fail(e);
  }
}

// Body: { style, category, icons: { name, svg, tags?: string }[], overwrite?: boolean }
export async function POST(request: Request) {
  const user = await adminUser();
  if (!user) return unauthorized();
  const body = await request.json().catch(() => null);
  const { style, category } = body ?? {};
  const items: { name: string; svg: string; tags?: string }[] = Array.isArray(body?.icons) ? body.icons : [];
  if (typeof style !== "string" || !ICON_NAME_RE.test(style)) return bad("Style không hợp lệ");
  if (typeof category !== "string" || !ICON_NAME_RE.test(category)) return bad("Danh mục phải là kebab-case tiếng Anh");
  if (!items.length) return bad("Không có icon nào");

  const errors: string[] = [];
  const files: Record<string, string> = {};
  const newTags: Record<string, string[]> = {};
  for (const { name, svg, tags } of items) {
    if (typeof name !== "string" || !ICON_NAME_RE.test(name)) errors.push(`"${name}": tên phải là kebab-case tiếng Anh`);
    else if (typeof svg !== "string") errors.push(`${name}: thiếu nội dung SVG`);
    else if (svg.length > 200 * 1024) errors.push(`${name}: file quá lớn (tối đa 200KB)`);
    else if (files[name]) errors.push(`${name}: bị trùng tên trong lần tải lên`);
    else {
      // Same checks and automatic fixes the admin shows before upload.
      const lint = lintSvg(svg, style);
      if (lint.errors.length) errors.push(`${name}: ${lint.errors.join("; ")}`);
      else {
        files[name] = lint.svg;
        const parsed = typeof tags === "string" ? parseTags(tags) : [];
        if (parsed.length) newTags[name] = parsed;
      }
    }
  }
  if (errors.length) return bad(errors.join("\n"));

  try {
    const existing = new Map((await listIcons()).filter((f) => f.style === style).map((f) => [f.name, f] as const));
    const dup = Object.keys(files).filter((n) => existing.has(n));
    if (dup.length && !body.overwrite) {
      return NextResponse.json({ error: `Đã tồn tại trong ${style}: ${dup.join(", ")}`, duplicates: dup }, { status: 409 });
    }
    const add = Object.fromEntries(Object.entries(files).map(([name, svg]) => [filePath({ style, category, name }), svg]));
    // Tags entered on upload replace the icon's tags (shared by all styles); empty input keeps existing ones.
    if (Object.keys(newTags).length) add[TAGS_FILE] = formatTagFile({ ...(await readTags()), ...newTags });
    // Overwriting an icon that lives in another category moves it.
    const remove = dup.map((n) => existing.get(n)!).filter((f) => f.category !== category).map(filePath);
    const names = Object.keys(files);
    const result = await commitChanges(`icons(${style}): add/update ${summary(names)}`, add, remove, { user });
    return done(result, { saved: names });
  } catch (e) {
    return fail(e);
  }
}

// Bulk edits. Body is one of:
//   { action: "move", names: string[], category }       move icons (all styles) to a category
//   { action: "rename", from, to }                      rename an icon (all styles + its tags)
//   { action: "tags", names: string[], add?: string[], remove?: string[] }
export async function PATCH(request: Request) {
  const user = await adminUser();
  if (!user) return unauthorized();
  const body = await request.json().catch(() => null);
  try {
    const all = await listIcons();

    if (body?.action === "move") {
      const names: string[] = Array.isArray(body.names) ? body.names : [];
      const category = body.category;
      if (typeof category !== "string" || !ICON_NAME_RE.test(category)) return bad("Danh mục phải là kebab-case tiếng Anh");
      const wanted = new Set(names);
      const move: FileMove[] = all
        .filter((f) => wanted.has(f.name) && f.category !== category)
        .map((f) => ({ from: filePath(f), to: filePath({ ...f, category }) }));
      if (!move.length) return bad("Các icon đã nằm trong danh mục này");
      const moved = [...new Set(all.filter((f) => wanted.has(f.name)).map((f) => f.name))];
      const result = await commitChanges(`icons: move ${summary(moved)} to ${category}`, {}, [], { move, user });
      return done(result, { moved });
    }

    if (body?.action === "rename") {
      const { from, to } = body;
      if (typeof from !== "string" || typeof to !== "string" || !ICON_NAME_RE.test(to)) return bad("Tên mới phải là kebab-case tiếng Anh");
      if (from === to) return bad("Tên mới trùng tên cũ");
      if (all.some((f) => f.name === to)) return bad(`Đã có icon tên "${to}"`);
      const move: FileMove[] = all.filter((f) => f.name === from).map((f) => ({ from: filePath(f), to: filePath({ ...f, name: to }) }));
      if (!move.length) return bad(`Không có icon "${from}"`);
      const tags = await readTags();
      const add: Record<string, string> = {};
      if (tags[from]) {
        tags[to] = tags[from];
        delete tags[from];
        add[TAGS_FILE] = formatTagFile(tags);
      }
      const result = await commitChanges(`icons: rename ${from} to ${to}`, add, [], { move, user });
      return done(result, { renamed: { from, to } });
    }

    if (body?.action === "tags") {
      const names: string[] = Array.isArray(body.names) ? body.names.filter((n: unknown) => typeof n === "string") : [];
      const addTags = parseTags(body.add ?? []);
      const removeTags = new Set(parseTags(body.remove ?? []));
      if (!names.length || (!addTags.length && !removeTags.size)) return bad("Chọn icon và nhập tag cần thêm hoặc bỏ");
      const known = new Set(all.map((f) => f.name));
      const tags = await readTags();
      for (const n of names.filter((x) => known.has(x))) {
        const next = [...new Set([...(tags[n] ?? []).filter((t) => !removeTags.has(t)), ...addTags])];
        if (next.length) tags[n] = next;
        else delete tags[n];
      }
      const result = await commitChanges(`tags: update ${summary(names)}`, { [TAGS_FILE]: formatTagFile(tags) }, [], { user });
      return done(result, { updated: names.length });
    }

    return bad("Thao tác không hợp lệ");
  } catch (e) {
    return fail(e);
  }
}

// Body: { names: string[], styles?: string[] }  (all styles when omitted)
export async function DELETE(request: Request) {
  const user = await adminUser();
  if (!user) return unauthorized();
  const body = await request.json().catch(() => null);
  const names: string[] = Array.isArray(body?.names) ? body.names.filter((n: unknown) => typeof n === "string") : [];
  const styles: string[] | null = Array.isArray(body?.styles) ? body.styles : null;
  if (!names.length || names.some((n) => !ICON_NAME_RE.test(n))) return bad("Danh sách icon không hợp lệ");
  try {
    const all = await listIcons();
    const wanted = new Set(names);
    const targets = all.filter((f) => wanted.has(f.name) && (!styles || styles.includes(f.style)));
    const deleted = [...new Set(targets.map((f) => f.name))];
    if (!targets.length) return NextResponse.json({ ok: true, deleted, files: 0 });

    // Drop tags of icons that no longer exist in any style.
    const removedPaths = new Set(targets.map(filePath));
    const gone = deleted.filter((n) => !all.some((f) => f.name === n && !removedPaths.has(filePath(f))));
    const add: Record<string, string> = {};
    if (gone.length) {
      const tags = await readTags();
      if (gone.some((n) => tags[n])) {
        gone.forEach((n) => delete tags[n]);
        add[TAGS_FILE] = formatTagFile(tags);
      }
    }
    const result = await commitChanges(`icons: remove ${summary(deleted)}`, add, [...removedPaths], { user });
    return done(result, { deleted, files: targets.length });
  } catch (e) {
    return fail(e);
  }
}
