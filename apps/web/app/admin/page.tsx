"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ICON_NAME_RE, toIconName, validateSvg } from "@/lib/svg";
import { rankIcons } from "@/lib/search";
import type { TagMap } from "@/lib/tags";
import { titleCase } from "@/lib/labels";
import { useIconData } from "@/lib/useIconData";

type IconFile = { style: string; category: string; name: string };
type Group = { name: string; category: string; styles: string[]; tags: string[] };
type Pending = { id: string; fileName: string; name: string; svg: string; tags: string; error: string | null };
type Notice = { kind: "ok" | "error"; text: string } | null;
type LoadResult =
  | { ok: true; mode: "local" | "github"; files: IconFile[]; tags: TagMap }
  | { ok: false; status?: number; error: string };

const STYLE_ORDER = ["outline", "outline-duo", "fill", "glyph-duo"];
const PAGE = 240;
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Lỗi ${res.status}`), { status: res.status });
  return data as T;
}

async function fetchFiles(): Promise<LoadResult> {
  try {
    const data = await call<{ mode: "local" | "github"; files: IconFile[]; tags: TagMap }>("GET", "/api/admin/icons");
    return { ok: true, ...data };
  } catch (e) {
    return { ok: false, status: (e as { status?: number }).status, error: (e as Error).message };
  }
}

export default function AdminPage() {
  const [state, setState] = useState<"loading" | "login" | "ready">("loading");
  const [mode, setMode] = useState<"local" | "github">("local");
  const [files, setFiles] = useState<IconFile[]>([]);
  const [tags, setTags] = useState<TagMap>({});
  const [notice, setNotice] = useState<Notice>(null);

  const apply = useCallback((r: LoadResult) => {
    if (r.ok) {
      setMode(r.mode);
      setFiles(r.files);
      setTags(r.tags);
      setState("ready");
    } else if (r.status === 401) setState("login");
    else {
      setState("ready");
      setNotice({ kind: "error", text: r.error });
    }
  }, []);

  const load = useCallback(() => fetchFiles().then(apply), [apply]);

  useEffect(() => {
    fetchFiles().then(apply);
  }, [apply]);

  const { groups, styles, categories } = useMemo(() => {
    const map = new Map<string, Group>();
    for (const f of files) {
      const g = map.get(f.name) ?? { name: f.name, category: f.category, styles: [], tags: tags[f.name] ?? [] };
      g.styles.push(f.style);
      map.set(f.name, g);
    }
    const byOrder = (a: string, b: string) =>
      (STYLE_ORDER.indexOf(a) + 1 || 99) - (STYLE_ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b);
    return {
      groups: [...map.values()].sort((a, b) => a.name.localeCompare(b.name)),
      styles: [...new Set(files.map((f) => f.style))].sort(byOrder),
      categories: [...new Set(files.map((f) => f.category))].sort(),
    };
  }, [files, tags]);

  if (state === "loading") return <p className="p-10 text-center text-muted">Đang tải…</p>;
  if (state === "login") return <Login onDone={load} />;

  const afterChange = (text: string) => {
    setNotice({
      kind: "ok",
      text:
        mode === "github"
          ? `${text} Đã commit lên GitHub, website sẽ cập nhật sau khi Vercel deploy xong (vài phút).`
          : `${text} Chạy lại "npm run dev" để build lại preview.`,
    });
    load();
  };
  const onError = (text: string) => setNotice({ kind: "error", text });

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold tracking-tight">Healing Icons · Admin</span>
          <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
            {mode === "github" ? "GitHub" : "Local"}
          </span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-muted hover:text-foreground">
            Xem thư viện
          </Link>
          <button
            onClick={async () => {
              await call("POST", "/api/admin/logout");
              setState("login");
            }}
            className="text-muted hover:text-foreground"
          >
            Đăng xuất
          </button>
        </div>
      </header>

      {notice && (
        <div
          className={`mb-6 flex items-start justify-between gap-4 whitespace-pre-line rounded-xl border px-4 py-3 text-sm ${
            notice.kind === "ok" ? "border-accent/40 bg-accent/10" : "border-danger/40 bg-danger/10"
          }`}
        >
          <span>{notice.text}</span>
          <button onClick={() => setNotice(null)} aria-label="Đóng" className="text-muted">
            ✕
          </button>
        </div>
      )}

      <Uploader
        files={files}
        styles={styles}
        categories={categories}
        onUploaded={(n) => afterChange(`Đã đăng tải ${n} icon.`)}
        onError={onError}
      />
      <IconManager
        groups={groups}
        styles={styles}
        categories={categories}
        onDeleted={(n) => afterChange(`Đã xóa ${n} icon.`)}
        onTagsSaved={(name) => afterChange(`Đã lưu tag cho "${name}".`)}
        onError={onError}
      />
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await call("POST", "/api/admin/login", { password });
            onDone();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <h1 className="text-lg font-semibold">Healing Icons · Admin</h1>
        <label className="mt-5 block text-sm text-muted" htmlFor="password">
          Mật khẩu
        </label>
        <input
          id="password"
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 h-11 w-full rounded-xl border border-line bg-background px-3 outline-none focus:border-accent"
        />
        {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        <button
          disabled={busy || !password}
          className="mt-5 h-11 w-full rounded-xl bg-accent font-medium text-on-accent disabled:opacity-50"
        >
          {busy ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </form>
    </div>
  );
}

const NEW_CATEGORY = "__new__";

function Uploader({
  files,
  styles,
  categories,
  onUploaded,
  onError,
}: {
  files: IconFile[];
  styles: string[];
  categories: string[];
  onUploaded: (count: number) => void;
  onError: (text: string) => void;
}) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [style, setStyle] = useState(styles[0] ?? "outline");
  const [categoryChoice, setCategoryChoice] = useState(categories[0] ?? NEW_CATEGORY);
  const [newCategory, setNewCategory] = useState("");
  const [overwrite, setOverwrite] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);

  const category = categoryChoice === NEW_CATEGORY ? newCategory : categoryChoice;
  const categoryError = category && !ICON_NAME_RE.test(category) ? "Danh mục phải là kebab-case tiếng Anh" : null;
  const existingNames = useMemo(
    () => new Set(files.filter((f) => f.style === style).map((f) => f.name)),
    [files, style],
  );

  const addFiles = async (list: FileList | File[]) => {
    const svgs = Array.from(list).filter((f) => f.name.toLowerCase().endsWith(".svg"));
    const items = await Promise.all(
      svgs.map(async (f) => {
        const svg = await f.text();
        return { id: crypto.randomUUID(), fileName: f.name, name: toIconName(f.name), svg, tags: "", error: validateSvg(svg) };
      }),
    );
    setPending((p) => [...p, ...items]);
  };

  const nameCounts = useMemo(() => {
    const m = new Map<string, number>();
    pending.forEach((p) => m.set(p.name, (m.get(p.name) ?? 0) + 1));
    return m;
  }, [pending]);

  const problem = (p: Pending) =>
    p.error ??
    (!ICON_NAME_RE.test(p.name)
      ? "Tên chỉ gồm a-z, 0-9 và dấu -"
      : (nameCounts.get(p.name) ?? 0) > 1
        ? "Trùng tên trong danh sách"
        : null);

  const hasProblem = pending.some((p) => problem(p));
  const duplicates = pending.filter((p) => existingNames.has(p.name));

  const upload = async () => {
    setBusy(true);
    try {
      await call("POST", "/api/admin/icons", {
        style,
        category,
        icons: pending.map(({ name, svg, tags }) => ({ name, svg, tags })),
        overwrite,
      });
      onUploaded(pending.length);
      setPending([]);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const selectClass = "h-10 rounded-xl border border-line bg-background px-3 text-sm outline-none focus:border-accent";

  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-semibold">Đăng tải icon</h2>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm text-muted">
          Style
          <select value={style} onChange={(e) => setStyle(e.target.value)} className={selectClass}>
            {styles.map((s) => (
              <option key={s} value={s}>
                {titleCase(s)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Danh mục
          <select value={categoryChoice} onChange={(e) => setCategoryChoice(e.target.value)} className={selectClass}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {titleCase(c)}
              </option>
            ))}
            <option value={NEW_CATEGORY}>+ Danh mục mới…</option>
          </select>
        </label>
        {categoryChoice === NEW_CATEGORY && (
          <label className="flex flex-col gap-1 text-sm text-muted">
            Tên danh mục mới
            <input
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value.toLowerCase().trim())}
              placeholder="vd: medical-tools"
              className={`${selectClass} font-mono`}
            />
          </label>
        )}
        {categoryError && <p className="pb-2 text-sm text-danger">{categoryError}</p>}
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center text-sm transition ${
          dragging ? "border-accent bg-accent/5" : "border-line hover:border-accent"
        }`}
      >
        <span className="font-medium">Kéo thả file .svg vào đây hoặc bấm để chọn</span>
        <span className="mt-1 text-muted">Chọn được nhiều file. Tên file sẽ thành tên icon (kebab-case tiếng Anh).</span>
        <input
          type="file"
          accept=".svg,image/svg+xml"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {pending.length > 0 && (
        <>
          <ul className="mt-4 max-h-96 divide-y divide-line overflow-y-auto">
            {pending.map((p) => {
              const err = problem(p);
              return (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {!p.error && <img src={svgUrl(p.svg)} alt="" className="h-6 w-6" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <input
                      value={p.name}
                      onChange={(e) =>
                        setPending((list) =>
                          list.map((x) => (x.id === p.id ? { ...x, name: e.target.value.toLowerCase().trim() } : x)),
                        )
                      }
                      className="h-9 w-full max-w-xs rounded-lg border border-line bg-background px-2 font-mono text-sm outline-none focus:border-accent"
                      aria-label={`Tên icon cho ${p.fileName}`}
                    />
                    <input
                      value={p.tags}
                      onChange={(e) =>
                        setPending((list) => list.map((x) => (x.id === p.id ? { ...x, tags: e.target.value } : x)))
                      }
                      placeholder="Tag, cách nhau bởi dấu phẩy (vd: heart, love, like)"
                      className="mt-1.5 h-9 w-full rounded-lg border border-line bg-background px-2 text-sm outline-none focus:border-accent"
                      aria-label={`Tag cho ${p.fileName}`}
                    />
                    <p className={`mt-0.5 truncate text-xs ${err ? "text-danger" : "text-muted"}`}>
                      {err ?? (existingNames.has(p.name) ? `Đã có trong ${titleCase(style)}, cần bật ghi đè` : p.fileName)}
                    </p>
                  </div>
                  <button
                    onClick={() => setPending((list) => list.filter((x) => x.id !== p.id))}
                    className="rounded-lg px-2 py-1 text-sm text-muted hover:text-danger"
                    aria-label={`Bỏ ${p.fileName}`}
                  >
                    Bỏ
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />
              Ghi đè icon trùng tên {duplicates.length > 0 && `(${duplicates.length})`}
            </label>
            <div className="flex gap-2">
              <button onClick={() => setPending([])} className="h-10 rounded-xl border border-line px-4 text-sm">
                Hủy
              </button>
              <button
                onClick={upload}
                disabled={busy || hasProblem || !category || !!categoryError || (duplicates.length > 0 && !overwrite)}
                className="h-10 rounded-xl bg-accent px-4 text-sm font-medium text-on-accent disabled:opacity-50"
              >
                {busy ? "Đang đăng tải…" : `Đăng tải ${pending.length} icon vào ${titleCase(style)}`}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function IconManager({
  groups,
  styles,
  categories,
  onDeleted,
  onTagsSaved,
  onError,
}: {
  groups: Group[];
  styles: string[];
  categories: string[];
  onDeleted: (count: number) => void;
  onTagsSaved: (name: string) => void;
  onError: (text: string) => void;
}) {
  const [editing, setEditing] = useState<Group | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [previewStyle, setPreviewStyle] = useState(styles[0] ?? "outline");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const rows = useIconData(previewStyle);
  const previews = useMemo(() => new Map((rows ?? []).map(([name, , svg]) => [name, svg])), [rows]);

  const filtered = useMemo(() => {
    const inCategory = category ? groups.filter((g) => g.category === category) : groups;
    return rankIcons(inCategory, query, (g) => g);
  }, [groups, query, category]);

  const filterKey = `${query}|${category}`;
  const [page, setPage] = useState({ key: filterKey, count: PAGE });
  const visibleCount = page.key === filterKey ? page.count : PAGE;

  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setPage({ key: filterKey, count: visibleCount + PAGE }),
      { rootMargin: "800px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [filterKey, visibleCount]);

  const toggle = (name: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  const remove = async (names: string[]) => {
    if (!names.length) return;
    const label = names.length === 1 ? `icon "${names[0]}"` : `${names.length} icon`;
    if (!confirm(`Xóa ${label} ở tất cả style? Có thể khôi phục lại từ lịch sử git.`)) return;
    setBusy(true);
    try {
      const res = await call<{ deleted: string[] }>("DELETE", "/api/admin/icons", { names });
      setSelected(new Set());
      onDeleted(res.deleted.length);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const fieldClass = "h-10 rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent";

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-semibold">
          Tất cả icon <span className="font-normal text-muted">({groups.length.toLocaleString("vi")})</span>
        </h2>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={fieldClass} aria-label="Danh mục">
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {titleCase(c)}
            </option>
          ))}
        </select>
        <select
          value={previewStyle}
          onChange={(e) => setPreviewStyle(e.target.value)}
          className={fieldClass}
          aria-label="Style xem trước"
        >
          {styles.map((s) => (
            <option key={s} value={s}>
              Xem: {titleCase(s)}
            </option>
          ))}
        </select>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo tên hoặc tag…"
          className={`${fieldClass} w-full sm:w-56`}
        />
      </div>

      {selected.size > 0 && (
        <div className="sticky top-0 z-10 mt-3 flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-2 text-sm shadow-sm">
          <span>Đã chọn {selected.size}</span>
          <div className="flex gap-2">
            <button onClick={() => setSelected(new Set())} className="rounded-lg px-3 py-1.5 text-muted">
              Bỏ chọn
            </button>
            <button
              onClick={() => remove([...selected])}
              disabled={busy}
              className="rounded-lg bg-danger px-3 py-1.5 font-medium text-white disabled:opacity-50"
            >
              {busy ? "Đang xóa…" : "Xóa đã chọn"}
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-muted">
          {groups.length === 0 ? "Chưa có icon nào. Hãy đăng tải ở trên." : "Không tìm thấy icon."}
        </p>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">{filtered.length.toLocaleString("vi")} icon</p>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2">
            {filtered.slice(0, visibleCount).map((g) => {
              const isSelected = selected.has(g.name);
              const svg = previews.get(g.name);
              return (
                <li
                  key={g.name}
                  className={`group relative flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border bg-surface p-2 ${
                    isSelected ? "border-accent ring-2 ring-accent/30" : "border-line"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggle(g.name)}
                    aria-label={`Chọn ${g.name}`}
                    className="absolute left-2 top-2"
                  />
                  <button
                    onClick={() => remove([g.name])}
                    disabled={busy}
                    className="absolute right-1.5 top-1.5 rounded-md px-1.5 text-xs text-muted opacity-0 hover:text-danger focus:opacity-100 group-hover:opacity-100"
                    aria-label={`Xóa ${g.name}`}
                  >
                    Xóa
                  </button>
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white">
                    {svg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={svgUrl(svg)} alt="" className="h-6 w-6" loading="lazy" />
                    ) : (
                      <span className="text-[9px] leading-tight text-neutral-500">
                        {g.styles.includes(previewStyle) ? "chưa build" : "không có"}
                      </span>
                    )}
                  </span>
                  <button
                    onClick={() => setEditing(g)}
                    className="w-full truncate text-center text-xs hover:text-accent"
                    title={`${g.name}\nTag: ${g.tags.join(", ") || "(chưa có)"}\nBấm để sửa tag`}
                  >
                    {g.name}
                  </button>
                  <span className="w-full truncate text-center text-[10px] text-muted">
                    {titleCase(g.category)} · {g.tags.length ? `${g.tags.length} tag` : <span className="text-danger">0 tag</span>}
                  </span>
                  <span className="flex gap-0.5" title={g.styles.map(titleCase).join(", ")}>
                    {styles.map((s) => (
                      <span
                        key={s}
                        className={`h-1.5 w-1.5 rounded-full ${g.styles.includes(s) ? "bg-accent" : "bg-line"}`}
                      />
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
          {visibleCount < filtered.length && <div ref={sentinel} className="h-10" />}
        </>
      )}

      {editing && (
        <TagEditor
          group={editing}
          svg={previews.get(editing.name)}
          onClose={() => setEditing(null)}
          onSaved={(name) => {
            setEditing(null);
            onTagsSaved(name);
          }}
          onError={onError}
        />
      )}
    </section>
  );
}

function TagEditor({
  group,
  svg,
  onClose,
  onSaved,
  onError,
}: {
  group: Group;
  svg: string | undefined;
  onClose: () => void;
  onSaved: (name: string) => void;
  onError: (text: string) => void;
}) {
  const [value, setValue] = useState(group.tags.join(", "));
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await call("PUT", "/api/admin/tags", { name: group.name, tags: value });
      onSaved(group.name);
    } catch (e) {
      onError((e as Error).message);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={`Sửa tag ${group.name}`}
        className="w-full max-w-lg rounded-t-2xl bg-surface p-6 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {svg && <img src={svgUrl(svg)} alt="" className="h-7 w-7" />}
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-semibold">{group.name}</h2>
            <p className="text-sm text-muted">
              {titleCase(group.category)} · {group.styles.map(titleCase).join(", ")}
            </p>
          </div>
        </div>
        <label className="mt-5 block text-sm text-muted" htmlFor="tags">
          Tag (tiếng Anh, cách nhau bởi dấu phẩy, dùng chung cho mọi style)
        </label>
        <textarea
          id="tags"
          autoFocus
          rows={4}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) save();
            if (e.key === "Escape") onClose();
          }}
          className="mt-1 w-full rounded-xl border border-line bg-background p-3 text-sm outline-none focus:border-accent"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="h-10 rounded-xl border border-line px-4 text-sm">
            Hủy
          </button>
          <button
            onClick={save}
            disabled={busy}
            className="h-10 rounded-xl bg-accent px-4 text-sm font-medium text-on-accent disabled:opacity-50"
          >
            {busy ? "Đang lưu…" : "Lưu tag"}
          </button>
        </div>
      </div>
    </div>
  );
}
