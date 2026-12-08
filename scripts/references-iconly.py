#!/usr/bin/env python3
"""Tải bộ tham khảo Iconly (tài khoản Pro của Linh) vào references/ (không commit, không vào build).

Chỉ chạy được trong môi trường cloud "Healing Icons": Developer API Key của Iconly được lưu ở đó
(network secret cho mcp.iconly.pro), proxy tự gắn vào request; script không đọc hay chứa key.
Tạo / thu hồi key: https://web.iconly.pro/settings/developer

  python3 scripts/references-iconly.py animations   # 3.879 Lottie JSON, ~2 giờ (giới hạn tốc độ MCP)
  python3 scripts/references-iconly.py icons        # ~41.000 SVG, tải thẳng từ kho của Iconly

Chạy lại được: bỏ qua file đã có, nhớ trang đã liệt kê. Chỉ để tham khảo cách vẽ / chuyển động;
không chép icon hay animation của Iconly vào Healing Icons.
"""
import json, os, re, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "references")
MCP = "https://mcp.iconly.pro/mcp"
HDR = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}


class RateLimit(Exception):
    pass


def _post(body, sid=None):
    h = dict(HDR, **({"Mcp-Session-Id": sid} if sid else {}))
    r = urllib.request.urlopen(urllib.request.Request(MCP, json.dumps(body).encode(), h), timeout=120)
    return r.headers.get("mcp-session-id"), r.read().decode()


def _parse(txt):
    for line in txt.splitlines():
        if line.startswith("data: "):
            return json.loads(line[6:])
    return json.loads(txt)


_local = threading.local()


def _session():
    if not getattr(_local, "sid", None):
        sid, _ = _post({"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {
            "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "client", "version": "1"}}})
        _post({"jsonrpc": "2.0", "method": "notifications/initialized"}, sid)
        _local.sid = sid
    return _local.sid


def call(name, args):
    """Gọi một tool MCP của Iconly, tự chờ khi bị giới hạn tốc độ, trả về JSON đã parse."""
    wait = 60
    for _ in range(40):
        try:
            _, txt = _post({"jsonrpc": "2.0", "id": 2, "method": "tools/call",
                            "params": {"name": name, "arguments": args}}, _session())
            d = _parse(txt)
            if "error" in d:
                raise RuntimeError(d["error"])
            r = d["result"]
            text = r["content"][0]["text"]
            if r.get("isError"):
                raise (RateLimit if "Rate limit" in text else RuntimeError)(text)
            return json.loads(text)
        except RateLimit:
            print(f"  giới hạn tốc độ, chờ {wait}s", flush=True)
            time.sleep(wait)
            wait = min(wait * 2, 900)
        except Exception as e:  # mạng chập chờn, phiên MCP hết hạn
            print("  lỗi:", str(e)[:120], flush=True)
            _local.sid = None
            time.sleep(10)
    raise SystemExit("Bỏ cuộc sau 40 lần thử")


slug = lambda s: re.sub(r"[^a-z0-9]+", "-", (s or "").lower()).strip("-") or "x"


def list_all(kind, out):
    """Liệt kê mọi mục (50 một trang), lưu tiến độ để chạy tiếp được."""
    tool, key = {"animations": ("search_animations", "animations"), "icons": ("search_icons", "icons")}[kind]
    part = os.path.join(out, "list.partial.json")
    items, page = json.load(open(part)) if os.path.exists(part) else ([], 1)
    while True:
        rows = call(tool, {"page": page, "page_size": 50}).get(key) or []
        if not rows:
            break
        items += rows
        print(f"trang {page}: {len(items)}", flush=True)
        page += 1
        json.dump([items, page], open(part, "w"))
        time.sleep(1.5)
    seen, uniq = set(), []
    for x in items:
        if x["id"] not in seen:
            seen.add(x["id"])
            uniq.append(x)
    return uniq


def meta(x, ext):
    m = {"id": x["id"], "name": (x["name"] or "").strip(), "category": x["category"]["name"],
         "style": x["style"]["name"], "type": x["icon_type"]["name"],
         "tags": [t["title"] for t in x.get("tags", []) if t.get("title")], "is_free": x.get("is_free")}
    m["file"] = f'{slug(m["category"])}/{slug(m["style"])}/{slug(m["type"])}/{slug(m["name"])}-{m["id"]}.{ext}'
    return m


def save(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + ".tmp", "wb") as f:
        f.write(data)
    os.replace(path + ".tmp", path)


def animations():
    out = os.path.join(ROOT, "iconly-animations")
    os.makedirs(out, exist_ok=True)
    idx = os.path.join(out, "index.json")
    items = json.load(open(idx)) if os.path.exists(idx) else [meta(x, "json") for x in list_all("animations", out)]
    json.dump(items, open(idx, "w"), ensure_ascii=False, indent=1)
    fails = []
    for n, m in enumerate(items, 1):
        p = os.path.join(out, m["file"])
        if os.path.exists(p):
            continue
        try:
            d = call("fetch_animation_lottie", {"id": m["id"]})
            save(p, json.dumps(d["content"], separators=(",", ":")).encode())
        except BaseException as e:
            fails.append([m["id"], str(e)[:200]])
        if n % 100 == 0:
            print(f"đã tải {n}/{len(items)}", flush=True)
        time.sleep(1)
    json.dump(fails, open(os.path.join(out, "failures.json"), "w"))
    print("XONG", len(items), "lỗi", len(fails))


def icons():
    """Liệt kê từng trang rồi tải ngay SVG của trang đó (link tải có hạn dùng ngắn)."""
    out = os.path.join(ROOT, "iconly-icons")
    os.makedirs(out, exist_ok=True)
    part = os.path.join(out, "list.partial.json")
    items, page = json.load(open(part)) if os.path.exists(part) else ([], 1)
    fails = []

    def get(x):
        m = meta(x, "svg")
        p = os.path.join(out, m["file"])
        if os.path.exists(p):
            return m
        url = x.get("svg_url") or x.get("download_url")
        for k in range(4):
            try:
                save(p, urllib.request.urlopen(url, timeout=60).read())
                return m
            except Exception as e:
                err = e
                time.sleep(3 * (k + 1))
        fails.append([m["id"], str(err)[:200]])
        return m

    with ThreadPoolExecutor(8) as ex:
        while True:
            rows = call("search_icons", {"page": page, "page_size": 50}).get("icons") or []
            if not rows:
                break
            items += list(ex.map(get, rows))
            print(f"trang {page}: {len(items)} icon, lỗi {len(fails)}", flush=True)
            page += 1
            json.dump([items, page], open(part, "w"))
            time.sleep(1)
    seen, uniq = set(), []
    for m in items:
        if m["id"] not in seen:
            seen.add(m["id"])
            uniq.append(m)
    json.dump(uniq, open(os.path.join(out, "index.json"), "w"), ensure_ascii=False, indent=1)
    json.dump(fails, open(os.path.join(out, "failures.json"), "w"))
    print("XONG", len(uniq), "lỗi", len(fails))


if __name__ == "__main__":
    {"animations": animations, "icons": icons}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: print(__doc__))()
