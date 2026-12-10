# Dựng trang duyệt animation (https://claude.ai/artifact/LciZpr1TYCtomwkRHF1QmS). Xem README.md.
import json, os, re, hashlib, datetime, sys
R=os.path.abspath(os.path.join(os.path.dirname(__file__),"../..")); OUT=sys.argv[1]; os.makedirs(OUT+"/data",exist_ok=True)
A=json.load(open(os.path.join(os.environ.get("WORK","/tmp/hl-match"),"assign.json")))
IDX={a["id"]:a for a in json.load(open(R+"/references/iconly-animations/index.json"))}
icons=json.load(open(R+"/src/generated/icons.json"))
cats=json.load(open(R+"/data/categories.json"))
P=json.load(open(os.path.join(OUT,"preset.json")))
sp=json.load(open(R+"/motion/keyframes/springs.json")); au=json.load(open(R+"/motion/keyframes/auto.json"))
ic_path=R+"/motion/keyframes/iconly.json"; ic=json.load(open(ic_path)) if os.path.exists(ic_path) else {}
# Mẫu Iconly: bỏ tên layer cho nhẹ, làm tròn số 2 chữ số. Dữ liệu này chỉ đăng lên trang duyệt riêng tư, không commit.
def rnd(o):
    if isinstance(o,float): return round(o,2)
    if isinstance(o,list): return [rnd(x) for x in o]
    if isinstance(o,dict): return {k:rnd(v) for k,v in o.items() if k not in ("nm","mn","cix")}
    return o
rows=[]; byc={}
for i in icons:
    n=i["n"]; svg=open(f"{R}/public/svg-animated/outline/{n}.svg").read()
    a=A.get(n,{"tier":2,"c":[]})
    src="iconly" if n in ic else "spring" if n in sp else "auto" if n in au else "preset"
    k="" if src in ("spring","iconly") else au[n]["kind"] if src=="auto" else P[n].get("preset","")
    rows.append({"n":n,"c":i["c"],"cl":cats.get(i["c"],i["c"]),"t":a["tier"],"src":src,"k":k,"m":[[c,s] for c,s in a["c"]],"h":hashlib.md5(svg.encode()).hexdigest()[:8],"f":i["c"],"g":f'{i["c"]}-{a["tier"]}'})
    byc.setdefault(i["c"],[]).append((n,svg,[c for c,_ in a["c"]]))
used={c for r in rows for c,_ in r["m"]}
meta={c:[IDX[c]["name"],IDX[c]["category"],IDX[c]["style"]] for c in used}
rows.sort(key=lambda r:(r["t"],r["cl"],r["n"]))
json.dump({"built":datetime.date.today().strftime("%d/%m/%Y"),"icons":rows,"meta":meta},open(OUT+"/data/icons.json","w"),separators=(",",":"),ensure_ascii=False)
cache={}; tot=0
for c,xs in byc.items():
    json.dump({n:s for n,s,_ in xs},open(f"{OUT}/data/h-{c}.json","w"),separators=(",",":"))
    def lot(cid):
        if cid not in cache: cache[cid]=rnd(json.load(open(R+"/references/iconly-animations/"+IDX[cid]["file"])))
        return cache[cid]
    for t in (0,1,2):
        L={cs[0]:lot(cs[0]) for n,_,cs in xs if cs and A.get(n,{"tier":2})["tier"]==t}
        if L:
            p=f"{OUT}/data/i-{c}-{t}.json"; json.dump(L,open(p,"w"),separators=(",",":")); tot+=os.path.getsize(p)
    for t in (0,1,2):
        L={x:lot(x) for n,_,cs in xs if A.get(n,{"tier":2})["tier"]==t for x in cs[1:]}
        if L:
            p=f"{OUT}/data/j-{c}-{t}.json"; json.dump(L,open(p,"w"),separators=(",",":")); tot+=os.path.getsize(p)
print(len(rows),"iconly MB",round(tot/1e6,1),"files",len(os.listdir(OUT+"/data")))
import collections; print(collections.Counter((r["t"],r["src"]) for r in rows))
