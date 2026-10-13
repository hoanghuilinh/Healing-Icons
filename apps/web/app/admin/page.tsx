"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ICON_NAME_RE, toIconName } from "@/lib/svg";
import { lintSvg, type LintResult } from "@/lib/svg-lint";
import { rankIcons } from "@/lib/search";
import type { TagMap } from "@/lib/tags";
import { titleCase } from "@/lib/labels";
import { loadStyle, useIconData } from "@/lib/useIconData";

type IconFile = { style: string; category: string; name: string };
type Group = { name: string; category: string; styles: string[]; tags: string[] };
type Pending = { id: string; fileName: string; name: string; svg: string; tags: string };
type Notice = { kind: "ok" | "error"; text: string; link?: { href: string; label: string } } | null;
type PendingChange = { number: number; title: string; url: string; branch: string; createdAt: string };
/** What a write returned: on GitHub, usually a pull request to review. */
type ChangeResult = { mode?: "local" | "direct" | "pr"; prUrl?: string; prNumber?: number };
type LoadResult =
  | { ok: true; mode: "local" | "github"; files: IconFile[]; tags: TagMap; pending: PendingChange[]; user: string }
  | { ok: false; status?: number; error: string };
type Methods = { password: boolean; github: boolean; user: string | null; tagSuggestions: boolean };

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
    const data = await call<Omit<Extract<LoadResult, { ok: true }>, "ok">>("GET", "/api/admin/icons");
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
  const [pending, setPending] = useState<PendingChange[]>([]);
  const [user, setUser] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [methods, setMethods] = useState<Methods | null>(null);

  useEffect(() => {
    call<Methods>("GET", "/api/admin/auth/methods").then(setMethods, () => {});
  }, []);

  const apply = useCallback((r: LoadResult) => {
    if (r.ok) {
      setMode(r.mode);
      setFiles(r.files);
      setTags(r.tags);
      setPending(r.pending ?? []);
      setUser(r.user);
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
  if (state === "login") return <Login methods={methods} onDone={load} />;

  const afterChange = (text: string, result: ChangeResult = {}) => {
    if (result.mode === "pr" && result.prUrl) {
      setNotice({
        kind: "ok",
        text: `${text} Đã tạo pull request #${result.prNumber}. Vercel đang build bản xem trước; merge PR để đưa lên website.`,
        link: { href: result.prUrl, label: `Mở PR #${result.prNumber}` },
      });
    } else {
      setNotice({
        kind: "ok",
        text:
          result.mode === "direct"
            ? `${text} Đã commit lên GitHub, website sẽ cập nhật sau khi Vercel deploy xong (vài phút).`
            : `${text} Chạy lại "npm run dev" để build lại preview.`,
      });
    }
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
          {user && (
            <span className="text-xs text-muted">{user === "password" ? "Đăng nhập bằng mật khẩu" : `@${user}`}</span>
          )}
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
          <span>
            {notice.text}
            {notice.link && (
              <>
                {" "}
                <a href={notice.link.href} target="_blank" rel="noreferrer" className="font-medium text-accent underline underline-offset-2">
                  {notice.link.label} ↗
                </a>
              </>
            )}
          </span>
          <button onClick={() => setNotice(null)} aria-label="Đóng" className="text-muted">
            ✕
          </button>
        </div>
      )}

      {pending.length > 0 && (
        <section className="mb-6 rounded-2xl border border-line bg-surface p-4">
          <h2 className="text-sm font-semibold">Thay đổi đang chờ duyệt ({pending.length})</h2>
          <p className="mt-1 text-xs text-muted">
            Chưa lên website cho tới khi được merge. Các PR cùng sửa tags.json có thể xung đột, nên merge lần lượt.
          </p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {pending.map((pr) => (
              <li key={pr.number} className="flex flex-wrap items-baseline gap-x-2">
                <a href={pr.url} target="_blank" rel="noreferrer" className="font-medium text-accent underline-offset-2 hover:underline">
                  #{pr.number}
                </a>
                <span>{pr.title}</span>
                <span className="text-xs text-muted">{new Date(pr.createdAt).toLocaleString("vi")}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Uploader
        files={files}
        styles={styles}
        categories={categories}
        tags={tags}
        canSuggest={!!methods?.tagSuggestions}
        onUploaded={(n, r) => afterChange(`Đã đăng tải ${n} icon.`, r)}
        onError={onError}
      />
      <IconManager
        groups={groups}
        styles={styles}
        categories={categories}
        canSuggest={!!methods?.tagSuggestions}
        onChanged={afterChange}
        onError={onError}
      />
    </div>
  );
}

function Login({ methods, onDone }: { methods: Methods | null; onDone: () => void }) {
  const [password, setPassword] = useState("");
  // ?error=… comes back from the GitHub sign-in callback.
  const [error, setError] = useState(() =>
    typeof window === "undefined" ? "" : (new URLSearchParams(window.location.search).get("error") ?? ""),
  );
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6">
        <h1 className="text-lg font-semibold">Healing Icons · Admin</h1>
        {methods?.github && (
          <a
            href="/api/admin/auth/github"
            className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-foreground font-medium text-background"
          >
            <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden>
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
            Đăng nhập bằng GitHub
          </a>
        )}
        {methods?.github && methods.password && <p className="my-4 text-center text-xs text-muted">hoặc</p>}
        {(methods?.password ?? true) && (
          <form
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
            <label className={`block text-sm text-muted ${methods?.github ? "" : "mt-5"}`} htmlFor="password">
              Mật khẩu
            </label>
            <input
              id="password"
              type="password"
              autoFocus={!methods?.github}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-line bg-background px-3 outline-none focus:border-accent"
            />
            <button
              disabled={busy || !password}
              className="mt-5 h-11 w-full rounded-xl bg-accent font-medium text-on-accent disabled:opacity-50"
            >
              {busy ? "Đang đăng nhập…" : "Đăng nhập"}
            </button>
          </form>
        )}
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      </div>
    </div>
  );
}

const NEW_CATEGORY = "__new__";

/** Asks Claude for tags (needs ANTHROPIC_API_KEY on the server). */
async function suggestTags(name: string, category: string, svg?: string) {
  const res = await call<{ tags: string[] }>("POST", "/api/admin/suggest-tags", { name, category, svg });
  return res.tags;
}

const mergeTags = (current: string, extra: string[]) =>
  [...new Set([...current.split(",").map((t) => t.trim()).filter(Boolean), ...extra])].join(", ");

/** SVG of each existing icon by style, for comparing an upload with its siblings. */
function useAllStyles(styles: string[], enabled: boolean) {
  const [data, setData] = useState<Record<string, Map<string, string>>>({});
  useEffect(() => {
    if (!enabled) return;
    for (const s of styles) {
      if (data[s]) continue;
      loadStyle(s)
        .then((rows) => setData((d) => ({ ...d, [s]: new Map(rows.map((r) => [r[0], r[2]])) })))
        .catch(() => {});
    }
  }, [styles, enabled, data]);
  return data;
}

function Uploader({
  files,
  styles,
  categories,
  tags,
  canSuggest,
  onUploaded,
  onError,
}: {
  files: IconFile[];
  styles: string[];
  categories: string[];
  tags: TagMap;
  canSuggest: boolean;
  onUploaded: (count: number, result: ChangeResult) => void;
  onError: (text: string) => void;
}) {
  const [pending, setPending] = useState<Pending[]>([]);
  const [style, setStyle] = useState(styles[0] ?? "outline");
  const [categoryChoice, setCategoryChoice] = useState(categories[0] ?? NEW_CATEGORY);
  const [newCategory, setNewCategory] = useState("");
  const [overwrite, setOverwrite] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [suggesting, setSuggesting] = useState<string | null>(null);
  const siblings = useAllStyles(styles, pending.length > 0);

  const category = categoryChoice === NEW_CATEGORY ? newCategory : categoryChoice;
  const categoryError = category && !ICON_NAME_RE.test(category) ? "Danh mục phải là kebab-case tiếng Anh" : null;
  const existingNames = useMemo(() => new Set(files.filter((f) => f.style === style).map((f) => f.name)), [files, style]);

  // Checks + automatic fixes for each file, for the chosen style (the server runs the same).
  const lints = useMemo(() => new Map(pending.map((p) => [p.id, lintSvg(p.svg, style)] as const)), [pending, style]);

  const addFiles = async (list: FileList | File[]) => {
    const svgs = Array.from(list).filter((f) => f.name.toLowerCase().endsWith(".svg"));
    const items = await Promise.all(
      svgs.map(async (f) => {
        const name = toIconName(f.name);
        return { id: crypto.randomUUID(), fileName: f.name, name, svg: await f.text(), tags: (tags[name] ?? []).join(", ") };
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
    lints.get(p.id)?.errors[0] ??
    (!ICON_NAME_RE.test(p.name)
      ? "Tên chỉ gồm a-z, 0-9 và dấu -"
      : (nameCounts.get(p.name) ?? 0) > 1
        ? "Trùng tên trong danh sách"
        : null);

  const hasProblem = pending.some((p) => problem(p));
  const duplicates = pending.filter((p) => existingNames.has(p.name));
  const update = (id: string, patch: Partial<Pending>) => setPending((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const suggest = async (p: Pending) => {
    setSuggesting(p.id);
    try {
      update(p.id, { tags: mergeTags(p.tags, await suggestTags(p.name, category || "no-category", lints.get(p.id)?.svg)) });
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setSuggesting(null);
    }
  };

  const upload = async () => {
    setBusy(true);
    try {
      const result = await call<ChangeResult>("POST", "/api/admin/icons", {
        style,
        category,
        icons: pending.map(({ id, name, tags }) => ({ name, svg: lints.get(id)!.svg, tags })),
        overwrite,
      });
      onUploaded(pending.length, result);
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
        <span className="mt-1 text-muted">
          Chọn được nhiều file. Tên file sẽ thành tên icon (kebab-case tiếng Anh). File được kiểm tra và chuẩn hóa tự động.
        </span>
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
          <ul className="mt-4 max-h-[32rem] divide-y divide-line overflow-y-auto">
            {pending.map((p) => {
              const err = problem(p);
              const lint = lints.get(p.id) as LintResult;
              const others = styles.filter((s) => s !== style && siblings[s]?.get(p.name));
              return (
                <li key={p.id} className="flex items-start gap-3 py-3">
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {!lint.errors.length && <img src={svgUrl(lint.svg)} alt="" className="h-7 w-7" />}
                    </span>
                    {others.length > 0 && (
                      <span className="flex gap-0.5" title={`Đã có ở: ${others.map(titleCase).join(", ")}`}>
                        {others.map((s) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={s} src={svgUrl(siblings[s].get(p.name)!)} alt={titleCase(s)} className="h-4 w-4 rounded bg-white" />
                        ))}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <input
                      value={p.name}
                      onChange={(e) => update(p.id, { name: e.target.value.toLowerCase().trim() })}
                      className="h-9 w-full max-w-xs rounded-lg border border-line bg-background px-2 font-mono text-sm outline-none focus:border-accent"
                      aria-label={`Tên icon cho ${p.fileName}`}
                    />
                    <div className="mt-1.5 flex gap-1.5">
                      <input
                        value={p.tags}
                        onChange={(e) => update(p.id, { tags: e.target.value })}
                        placeholder="Tag, cách nhau bởi dấu phẩy (vd: heart, love, like)"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-background px-2 text-sm outline-none focus:border-accent"
                        aria-label={`Tag cho ${p.fileName}`}
                      />
                      {canSuggest && (
                        <button
                          onClick={() => suggest(p)}
                          disabled={suggesting === p.id || !ICON_NAME_RE.test(p.name)}
                          className="h-9 shrink-0 rounded-lg border border-line px-2.5 text-sm hover:border-accent hover:text-accent disabled:opacity-50"
                          title="Gợi ý tag bằng Claude"
                        >
                          {suggesting === p.id ? "…" : "✨ Gợi ý"}
                        </button>
                      )}
                    </div>
                    <p className={`mt-1 truncate text-xs ${err ? "text-danger" : "text-muted"}`}>
                      {err ?? (existingNames.has(p.name) ? `Đã có trong ${titleCase(style)}, cần bật ghi đè` : p.fileName)}
                    </p>
                    {!err && lint.warnings.map((w) => (
                      <p key={w} className="text-xs text-amber-700 dark:text-amber-400">
                        ⚠ {w}
                      </p>
                    ))}
                    {!err && lint.fixed.length > 0 && <p className="text-xs text-muted">Đã chuẩn hóa: {lint.fixed.join("; ")}</p>}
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
  canSuggest,
  onChanged,
  onError,
}: {
  groups: Group[];
  styles: string[];
  categories: string[];
  canSuggest: boolean;
  onChanged: (text: string, result: ChangeResult) => void;
  onError: (text: string) => void;
}) {
  const [editing, setEditing] = useState<Group | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [previewStyle, setPreviewStyle] = useState(styles[0] ?? "outline");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [bulk, setBulk] = useState<"" | "move" | "tags" | "rename">("");
  const [moveTo, setMoveTo] = useState("");
  const [tagsAdd, setTagsAdd] = useState("");
  const [tagsRemove, setTagsRemove] = useState("");
  const [renameTo, setRenameTo] = useState("");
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

  const run = async (method: string, body: object, text: (r: ChangeResult & Record<string, unknown>) => string) => {
    setBusy(true);
    try {
      const res = await call<ChangeResult & Record<string, unknown>>(method, "/api/admin/icons", body);
      setSelected(new Set());
      setBulk("");
      onChanged(text(res), res);
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = (names: string[]) => {
    if (!names.length) return;
    const label = names.length === 1 ? `icon "${names[0]}"` : `${names.length} icon`;
    if (!confirm(`Xóa ${label} ở tất cả style? Có thể khôi phục lại từ lịch sử git.`)) return;
    run("DELETE", { names }, (r) => `Đã xóa ${(r.deleted as string[]).length} icon.`);
  };

  const names = [...selected];
  const fieldClass = "h-10 rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent";
  const smallField = "h-9 rounded-lg border border-line bg-background px-2 text-sm outline-none focus:border-accent";
  const bulkTab = (key: typeof bulk, label: string, disabled = false) => (
    <button
      onClick={() => setBulk(bulk === key ? "" : key)}
      disabled={disabled || busy}
      className={`rounded-lg px-3 py-1.5 disabled:opacity-40 ${bulk === key ? "bg-accent-soft text-accent" : "text-muted hover:text-foreground"}`}
    >
      {label}
    </button>
  );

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
        <select value={previewStyle} onChange={(e) => setPreviewStyle(e.target.value)} className={fieldClass} aria-label="Style xem trước">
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
        <div className="sticky top-0 z-10 mt-3 rounded-xl border border-line bg-surface px-4 py-2 text-sm shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2 font-medium">Đã chọn {selected.size}</span>
            {bulkTab("move", "Chuyển danh mục")}
            {bulkTab("tags", "Thêm / bỏ tag")}
            {bulkTab("rename", "Đổi tên", selected.size !== 1)}
            <button onClick={() => setSelected(new Set())} className="ml-auto rounded-lg px-3 py-1.5 text-muted">
              Bỏ chọn
            </button>
            <button
              onClick={() => remove(names)}
              disabled={busy}
              className="rounded-lg bg-danger px-3 py-1.5 font-medium text-white disabled:opacity-50"
            >
              {busy ? "Đang xử lý…" : "Xóa đã chọn"}
            </button>
          </div>
          {bulk === "move" && (
            <form
              className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                run("PATCH", { action: "move", names, category: moveTo }, (r) => `Đã chuyển ${(r.moved as string[]).length} icon sang ${titleCase(moveTo)}.`);
              }}
            >
              <input
                list="admin-categories"
                value={moveTo}
                onChange={(e) => setMoveTo(e.target.value.toLowerCase().trim())}
                placeholder="Danh mục (có sẵn hoặc mới)"
                className={`${smallField} font-mono`}
              />
              <datalist id="admin-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <button disabled={busy || !ICON_NAME_RE.test(moveTo)} className="h-9 rounded-lg bg-accent px-3 font-medium text-on-accent disabled:opacity-50">
                Chuyển {selected.size} icon
              </button>
            </form>
          )}
          {bulk === "tags" && (
            <form
              className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                run("PATCH", { action: "tags", names, add: tagsAdd, remove: tagsRemove }, (r) => `Đã cập nhật tag cho ${r.updated} icon.`);
              }}
            >
              <input value={tagsAdd} onChange={(e) => setTagsAdd(e.target.value)} placeholder="Thêm tag (cách nhau dấu phẩy)" className={smallField} />
              <input value={tagsRemove} onChange={(e) => setTagsRemove(e.target.value)} placeholder="Bỏ tag" className={smallField} />
              <button disabled={busy || !(tagsAdd.trim() || tagsRemove.trim())} className="h-9 rounded-lg bg-accent px-3 font-medium text-on-accent disabled:opacity-50">
                Cập nhật {selected.size} icon
              </button>
            </form>
          )}
          {bulk === "rename" && selected.size === 1 && (
            <form
              className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                run("PATCH", { action: "rename", from: names[0], to: renameTo }, () => `Đã đổi tên ${names[0]} thành ${renameTo}.`);
              }}
            >
              <span className="font-mono text-muted">{names[0]} →</span>
              <input
                value={renameTo}
                onChange={(e) => setRenameTo(e.target.value.toLowerCase().trim())}
                placeholder="ten-moi"
                className={`${smallField} font-mono`}
              />
              <button disabled={busy || !ICON_NAME_RE.test(renameTo)} className="h-9 rounded-lg bg-accent px-3 font-medium text-on-accent disabled:opacity-50">
                Đổi tên
              </button>
              <span className="text-xs text-muted">Đổi tên là thay đổi phá vỡ với người đang dùng tên cũ.</span>
            </form>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="py-16 text-center text-muted">{groups.length === 0 ? "Chưa có icon nào. Hãy đăng tải ở trên." : "Không tìm thấy icon."}</p>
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
                    className="absolute top-2 left-2"
                  />
                  <button
                    onClick={() => remove([g.name])}
                    disabled={busy}
                    className="absolute top-1.5 right-1.5 rounded-md px-1.5 text-xs text-muted opacity-0 group-hover:opacity-100 hover:text-danger focus:opacity-100"
                    aria-label={`Xóa ${g.name}`}
                  >
                    Xóa
                  </button>
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-white">
                    {svg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={svgUrl(svg)} alt="" className="h-6 w-6" loading="lazy" />
                    ) : (
                      <span className="text-[9px] leading-tight text-neutral-500">{g.styles.includes(previewStyle) ? "chưa build" : "không có"}</span>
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
                      <span key={s} className={`h-1.5 w-1.5 rounded-full ${g.styles.includes(s) ? "bg-accent" : "bg-line"}`} />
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
          canSuggest={canSuggest}
          onClose={() => setEditing(null)}
          onSaved={(name, result) => {
            setEditing(null);
            onChanged(`Đã lưu tag cho "${name}".`, result);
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
  canSuggest,
  onClose,
  onSaved,
  onError,
}: {
  group: Group;
  svg: string | undefined;
  canSuggest: boolean;
  onClose: () => void;
  onSaved: (name: string, result: ChangeResult) => void;
  onError: (text: string) => void;
}) {
  const [value, setValue] = useState(group.tags.join(", "));
  const [busy, setBusy] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const result = await call<ChangeResult>("PUT", "/api/admin/tags", { name: group.name, tags: value });
      onSaved(group.name, result);
    } catch (e) {
      onError((e as Error).message);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const suggest = async () => {
    setSuggesting(true);
    try {
      const extra = await suggestTags(group.name, group.category, svg);
      setValue((v) => mergeTags(v, extra));
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setSuggesting(false);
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
        <div className="mt-5 flex items-end justify-between gap-3">
          <label className="block text-sm text-muted" htmlFor="tags">
            Tag (tiếng Anh, cách nhau bởi dấu phẩy, dùng chung cho mọi style)
          </label>
          {canSuggest && (
            <button
              onClick={suggest}
              disabled={suggesting}
              className="shrink-0 rounded-lg border border-line px-2.5 py-1 text-sm hover:border-accent hover:text-accent disabled:opacity-50"
            >
              {suggesting ? "Đang gợi ý…" : "✨ Gợi ý"}
            </button>
          )}
        </div>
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
          <button onClick={save} disabled={busy} className="h-10 rounded-xl bg-accent px-4 text-sm font-medium text-on-accent disabled:opacity-50">
            {busy ? "Đang lưu…" : "Lưu tag"}
          </button>
        </div>
      </div>
    </div>
  );
}
