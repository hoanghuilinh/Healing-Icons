// Icon storage for the admin. Files live at icons/<style>/<category>/<name>.svg
// - GITHUB_TOKEN set (production): reads the GitHub repo and writes with one commit per change.
//   ADMIN_CHANGES=pr: every change becomes a pull request on a new admin/... branch instead
//   (Vercel builds a preview; merging it publishes the change). Needs a token with
//   Contents: Read and write + Pull requests: Read and write. Default: direct commits.
// - Otherwise (local dev): reads/writes the /icons folder on disk.
import { mkdir, readdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { TagMap } from "./tags";

export type IconFile = { style: string; category: string; name: string };
/** A file to move/copy without re-uploading its content (git blob sha on GitHub). */
export type FileMove = { from: string; to: string };
export type ChangeResult = { mode: "local" | "direct" | "pr"; prUrl?: string; prNumber?: number };
export type PendingChange = { number: number; title: string; url: string; branch: string; createdAt: string };

const ICONS_PATH = "icons";
export const TAGS_FILE = "tags.json";
// Local mode only: turbopackIgnore keeps the build from tracing (and bundling) the whole icons folder.
const localDir = () => path.resolve(/* turbopackIgnore: true */ process.cwd(), "../..", ICONS_PATH);
export const filePath = (f: IconFile) => `${f.style}/${f.category}/${f.name}.svg`;

const gh = {
  token: process.env.GITHUB_TOKEN,
  repo: process.env.GITHUB_REPO || "hoanghuilinh/Healing-Icons",
  branch: process.env.GITHUB_BRANCH || "main",
};

export const storageMode = () => {
  if (gh.token) return "github";
  if (process.env.VERCEL) throw new Error("Chưa cấu hình GITHUB_TOKEN trên Vercel, admin không thể lưu icon");
  return "local";
};

function parsePath(rel: string): IconFile | null {
  const m = rel.match(/^([^/]+)\/([^/]+)\/([^/]+)\.svg$/);
  return m ? { style: m[1], category: m[2], name: m[3] } : null;
}

async function api<T>(route: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`https://api.github.com/repos/${gh.repo}${route}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${gh.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
  return res.json() as Promise<T>;
}

const changesMode = () => (process.env.ADMIN_CHANGES === "pr" ? "pr" : "direct");

async function githubTree() {
  const ref = await api<{ object: { sha: string } }>(`/git/ref/heads/${gh.branch}`);
  const tree = await api<{ tree: { path: string; type: string; sha: string }[]; truncated: boolean }>(
    `/git/trees/${ref.object.sha}?recursive=1`,
  );
  if (tree.truncated) throw new Error("Repo quá lớn để liệt kê qua GitHub API");
  return tree.tree;
}

async function githubList(): Promise<IconFile[]> {
  return (await githubTree())
    .filter((t) => t.type === "blob" && t.path.startsWith(`${ICONS_PATH}/`))
    .map((t) => parsePath(t.path.slice(ICONS_PATH.length + 1)))
    .filter((f): f is IconFile => !!f);
}

/** Open pull requests created by the admin (changes waiting to be merged). */
export async function listPendingChanges(): Promise<PendingChange[]> {
  if (storageMode() === "local" || changesMode() === "direct") return [];
  const pulls = await api<{ number: number; title: string; html_url: string; created_at: string; head: { ref: string } }[]>(
    `/pulls?state=open&base=${gh.branch}&per_page=50`,
  );
  return pulls
    .filter((p) => p.head.ref.startsWith("admin/"))
    .map((p) => ({ number: p.number, title: p.title, url: p.html_url, branch: p.head.ref, createdAt: p.created_at }));
}

async function localList(): Promise<IconFile[]> {
  const dirs = async (p: string) =>
    (await readdir(p, { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name);
  const out: IconFile[] = [];
  for (const style of await dirs(localDir())) {
    for (const category of await dirs(path.join(localDir(), style))) {
      for (const file of await readdir(path.join(localDir(), style, category))) {
        if (file.endsWith(".svg")) out.push({ style, category, name: file.slice(0, -4) });
      }
    }
  }
  return out;
}

/** Reads icons/tags.json (path "tags.json" for commitChanges). */
export async function readTags(): Promise<TagMap> {
  if (storageMode() === "local") {
    const raw = await readFile(path.join(localDir(), TAGS_FILE), "utf8").catch(() => null);
    return raw ? JSON.parse(raw) : {};
  }
  const res = await fetch(
    `https://api.github.com/repos/${gh.repo}/contents/${ICONS_PATH}/${TAGS_FILE}?ref=${gh.branch}`,
    {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${gh.token}`,
        Accept: "application/vnd.github.raw+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    },
  );
  if (res.status === 404) return {};
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
  return res.json();
}

export async function listIcons(): Promise<IconFile[]> {
  return storageMode() === "github" ? githubList() : localList();
}

/**
 * Applies all changes at once (one commit; on GitHub, one pull request unless ADMIN_CHANGES=direct).
 * Paths are relative to icons/ ("<style>/<category>/<name>.svg" or "tags.json").
 * `add` writes contents, `move` relocates existing files, `remove` deletes.
 */
export async function commitChanges(
  message: string,
  add: Record<string, string>,
  remove: string[],
  opts: { move?: FileMove[]; user?: string } = {},
): Promise<ChangeResult> {
  const move = opts.move ?? [];
  if (storageMode() === "local") {
    for (const m of move) {
      await mkdir(path.dirname(path.join(localDir(), m.to)), { recursive: true });
      await rename(path.join(localDir(), m.from), path.join(localDir(), m.to));
    }
    for (const [rel, content] of Object.entries(add)) {
      await mkdir(path.dirname(path.join(localDir(), rel)), { recursive: true });
      await writeFile(path.join(localDir(), rel), content);
    }
    await Promise.all(remove.map((rel) => unlink(path.join(localDir(), rel)).catch(() => {})));
    return { mode: "local" };
  }

  const ref = await api<{ object: { sha: string } }>(`/git/ref/heads/${gh.branch}`);
  const parent = await api<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
  // Moves reuse the existing blobs: look up their shas in the current tree.
  const shas = new Map<string, string>();
  if (move.length) {
    for (const t of await githubTree()) if (t.type === "blob") shas.set(t.path, t.sha);
  }
  const tree = await api<{ sha: string }>(`/git/trees`, {
    method: "POST",
    body: JSON.stringify({
      base_tree: parent.tree.sha,
      tree: [
        ...Object.entries(add).map(([rel, content]) => ({ path: `${ICONS_PATH}/${rel}`, mode: "100644", type: "blob", content })),
        ...move.flatMap((m) => {
          const sha = shas.get(`${ICONS_PATH}/${m.from}`);
          if (!sha) throw new Error(`Không tìm thấy file ${m.from}`);
          return [
            { path: `${ICONS_PATH}/${m.to}`, mode: "100644", type: "blob", sha },
            { path: `${ICONS_PATH}/${m.from}`, mode: "100644", type: "blob", sha: null },
          ];
        }),
        ...remove.map((rel) => ({ path: `${ICONS_PATH}/${rel}`, mode: "100644", type: "blob", sha: null })),
      ],
    }),
  });
  const trailer = opts.user ? `

Admin-User: ${opts.user}` : "";
  const commit = await api<{ sha: string }>(`/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message: message + trailer, tree: tree.sha, parents: [ref.object.sha] }),
  });

  if (changesMode() === "direct") {
    await api(`/git/refs/heads/${gh.branch}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });
    return { mode: "direct" };
  }

  // Pull request: new branch admin/<date>-<slug>, PR into the main branch.
  const slug = message.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const branch = `admin/${stamp}-${slug}`;
  await api(`/git/refs`, { method: "POST", body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: commit.sha }) });
  try {
    const pr = await api<{ html_url: string; number: number }>(`/pulls`, {
      method: "POST",
      body: JSON.stringify({
        title: message,
        head: branch,
        base: gh.branch,
        body: `Requested from /admin${opts.user && opts.user !== "password" ? ` by @${opts.user}` : ""}.

Vercel builds a preview of this branch; merge to publish the change.`,
      }),
    });
    return { mode: "pr", prUrl: pr.html_url, prNumber: pr.number };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes(" 403")) {
      throw new Error(`Đã tạo nhánh ${branch} nhưng token chưa có quyền tạo pull request (cần "Pull requests: Read and write")`);
    }
    throw e;
  }
}
