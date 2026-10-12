// Icon storage for the admin. Files live at icons/<style>/<category>/<name>.svg
// - GITHUB_TOKEN set (production): reads/writes the GitHub repo via commits.
//   Vercel redeploys on every commit, which rebuilds the website data.
// - Otherwise (local dev): reads/writes the /icons folder on disk.
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { TagMap } from "./tags";

export type IconFile = { style: string; category: string; name: string };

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

async function githubList(): Promise<IconFile[]> {
  const ref = await api<{ object: { sha: string } }>(`/git/ref/heads/${gh.branch}`);
  const tree = await api<{ tree: { path: string; type: string }[]; truncated: boolean }>(
    `/git/trees/${ref.object.sha}?recursive=1`,
  );
  if (tree.truncated) throw new Error("Repo quá lớn để liệt kê qua GitHub API");
  return tree.tree
    .filter((t) => t.type === "blob" && t.path.startsWith(`${ICONS_PATH}/`))
    .map((t) => parsePath(t.path.slice(ICONS_PATH.length + 1)))
    .filter((f): f is IconFile => !!f);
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
 * Applies all changes at once (one commit on GitHub).
 * `add` maps "<style>/<category>/<name>.svg" -> content; `remove` lists paths of the same shape.
 */
export async function commitChanges(message: string, add: Record<string, string>, remove: string[]) {
  if (storageMode() === "local") {
    for (const [rel, content] of Object.entries(add)) {
      await mkdir(path.dirname(path.join(localDir(), rel)), { recursive: true });
      await writeFile(path.join(localDir(), rel), content);
    }
    await Promise.all(remove.map((rel) => unlink(path.join(localDir(), rel)).catch(() => {})));
    return;
  }

  const ref = await api<{ object: { sha: string } }>(`/git/ref/heads/${gh.branch}`);
  const parent = await api<{ tree: { sha: string } }>(`/git/commits/${ref.object.sha}`);
  const tree = await api<{ sha: string }>(`/git/trees`, {
    method: "POST",
    body: JSON.stringify({
      base_tree: parent.tree.sha,
      tree: [
        ...Object.entries(add).map(([rel, content]) => ({
          path: `${ICONS_PATH}/${rel}`,
          mode: "100644",
          type: "blob",
          content,
        })),
        ...remove.map((rel) => ({ path: `${ICONS_PATH}/${rel}`, mode: "100644", type: "blob", sha: null })),
      ],
    }),
  });
  const commit = await api<{ sha: string }>(`/git/commits`, {
    method: "POST",
    body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] }),
  });
  await api(`/git/refs/heads/${gh.branch}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });
}
