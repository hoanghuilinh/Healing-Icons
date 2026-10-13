// lib/storage.ts against a fake GitHub API (no network, no real pull requests).
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.GITHUB_TOKEN = "test-token";
process.env.GITHUB_REPO = "owner/repo";
process.env.GITHUB_BRANCH = "main";

type Call = { method: string; path: string; body?: Record<string, unknown> };

function fakeGitHub(opts: { pullsStatus?: number } = {}) {
  const calls: Call[] = [];
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const path = url.pathname.replace("/repos/owner/repo", "") + url.search;
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body });
    const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
    if (method === "GET" && path === "/git/ref/heads/main") return json({ object: { sha: "head" } });
    if (method === "GET" && path === "/git/commits/head") return json({ tree: { sha: "tree0" } });
    if (method === "GET" && path.startsWith("/git/trees/head")) {
      return json({ truncated: false, tree: [{ path: "icons/outline/arrows/old.svg", type: "blob", sha: "blob-old" }] });
    }
    if (method === "POST" && path === "/git/trees") return json({ sha: "tree1" });
    if (method === "POST" && path === "/git/commits") return json({ sha: "commit1" });
    if (method === "POST" && path === "/git/refs") return json({ ref: body!.ref });
    if (method === "PATCH" && path === "/git/refs/heads/main") return json({});
    if (method === "POST" && path === "/pulls") {
      return opts.pullsStatus ? new Response("forbidden", { status: opts.pullsStatus }) : json({ html_url: "https://github.com/owner/repo/pull/7", number: 7 });
    }
    return new Response(`unexpected ${method} ${path}`, { status: 500 });
  }) as typeof fetch;
  return calls;
}

const { commitChanges } = await import("../lib/storage.ts");

test("PR mode: one commit on a new admin/ branch and a pull request", async () => {
  process.env.ADMIN_CHANGES = "pr";
  const calls = fakeGitHub();
  const result = await commitChanges(
    "icons: rename old to new",
    { "tags.json": "{}\n" },
    [],
    { move: [{ from: "outline/arrows/old.svg", to: "outline/arrows/new.svg" }], user: "hoanghuilinh" },
  );
  assert.deepEqual(result, { mode: "pr", prUrl: "https://github.com/owner/repo/pull/7", prNumber: 7 });

  const tree = calls.find((c) => c.path === "/git/trees")!.body!.tree as { path: string; sha?: string | null; content?: string }[];
  assert.deepEqual(tree.find((t) => t.path === "icons/outline/arrows/new.svg")?.sha, "blob-old"); // blob reused, no re-upload
  assert.equal(tree.find((t) => t.path === "icons/outline/arrows/old.svg")?.sha, null);
  assert.equal(tree.find((t) => t.path === "icons/tags.json")?.content, "{}\n");

  const commit = calls.find((c) => c.path === "/git/commits" && c.method === "POST")!.body!;
  assert.match(String(commit.message), /Admin-User: hoanghuilinh$/);
  const ref = calls.find((c) => c.path === "/git/refs")!.body!;
  assert.match(String(ref.ref), /^refs\/heads\/admin\/\d{14}-icons-rename-old-to-new$/);
  assert.ok(!calls.some((c) => c.method === "PATCH"), "main is not touched");
  const pr = calls.find((c) => c.path === "/pulls")!.body!;
  assert.equal(pr.base, "main");
  assert.match(String(pr.body), /@hoanghuilinh/);
});

test("direct mode (default): commits straight to the branch", async () => {
  delete process.env.ADMIN_CHANGES;
  const calls = fakeGitHub();
  const result = await commitChanges("tags: update heart", { "tags.json": "{}\n" }, []);
  assert.deepEqual(result, { mode: "direct" });
  assert.ok(calls.some((c) => c.method === "PATCH" && c.path === "/git/refs/heads/main"));
  assert.ok(!calls.some((c) => c.path === "/pulls"));
  process.env.ADMIN_CHANGES = "pr";
});

test("a token without pull request permission gets a clear error", async () => {
  fakeGitHub({ pullsStatus: 403 });
  await assert.rejects(() => commitChanges("icons: remove x", {}, ["outline/arrows/x.svg"]), /Pull requests: Read and write/);
});

test("moving a file that does not exist fails before anything is written", async () => {
  const calls = fakeGitHub();
  await assert.rejects(
    () => commitChanges("icons: move", {}, [], { move: [{ from: "outline/arrows/missing.svg", to: "outline/x/missing.svg" }] }),
    /Không tìm thấy file/,
  );
  assert.ok(!calls.some((c) => c.method === "POST"));
});
