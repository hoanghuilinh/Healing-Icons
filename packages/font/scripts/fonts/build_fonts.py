"""Builds the Healing Icons icon fonts from /icons/<style>/<category>/<name>.svg.

Run through `npm run build -w @healing-icons/font` (scripts/fonts.mjs sets up Python). Output in
packages/font/dist:

  healing-icons-<style>.ttf     install on Windows/macOS, Figma, Office, WinUI/WPF
  healing-icons-<style>.woff2   web
  healing-icons.css             @font-face + .hi-font-<style> + .hi-<name> classes
  codepoints.json               { name: hex code point }

Every icon is a glyph on a fixed Private Use Area code point (icons/codepoints.json, shared by all
styles) and a ligature: typing "heart" in the font shows the heart. Code points are never reused or
changed; new icons get the next free one and the file is updated (commit it, the Release does).

Strokes are expanded to filled outlines with Skia (skia-pathops) and unioned per icon. Parts drawn
with opacity (the duo styles' second layer) become COLRv1 layers in the text color at that opacity;
apps without color-font support show the fallback outline (the opaque parts, or everything when
nothing is opaque).

usage: python build_fonts.py <icons-dir> <out-dir> --version 1.2.3 [--styles fill,outline]
"""
import argparse
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
import pathops
from fontTools.colorLib.builder import buildCOLR, buildCPAL
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.transform import Transform
from fontTools.pens.basePen import BasePen
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib.tables import otTables as ot

UPM = 1000
DESCENT = 150  # the icon box sits on the baseline like a capital letter, 150 units below it
VIEWBOX = 18
FOREGROUND = 0xFFFF  # COLR palette index meaning "the current text color"

STYLE_ORDER = ["outline", "outline-duo", "fill", "glyph-duo"]
STYLE_NAMES = {"outline": "Outline", "outline-duo": "Outline Duo", "fill": "Fill", "glyph-duo": "Glyph Duo"}
# CSS classes the font stylesheet and animations.css already use: no icon may be called this.
RESERVED = {f"font-{s}" for s in STYLE_ORDER} | {
    "spin", "spin-reverse", "pulse", "beat", "fade", "bounce", "shake", "wiggle", "float"}

LETTERS = {c: c for c in "abcdefghijklmnopqrstuvwxyz"}
LETTERS.update(zip("0123456789", "zero one two three four five six seven eight nine".split()))
LETTERS["-"] = "hyphen"

# Private Use Areas: the BMP one first, then Supplementary Private Use Area-A.
PUA_RANGES = [(0xE000, 0xF8FF), (0xF0000, 0xFFFFD)]

CAPS = {"round": pathops.LineCap.ROUND_CAP, "square": pathops.LineCap.SQUARE_CAP, "butt": pathops.LineCap.BUTT_CAP}
JOINS = {"round": pathops.LineJoin.ROUND_JOIN, "bevel": pathops.LineJoin.BEVEL_JOIN, "miter": pathops.LineJoin.MITER_JOIN}
SKIP_TAGS = {"defs", "clipPath", "mask", "linearGradient", "radialGradient", "title", "desc", "style"}
INHERITED = ("fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit",
             "fill-rule", "fill-opacity", "stroke-opacity")


def num(v, default=0.0):
    if v is None or v == "":
        return default
    return float(re.sub(r"px$", "", v.strip()))


def parse_transform(s):
    t = Transform()
    for name, args in re.findall(r"(\w+)\s*\(([^)]*)\)", s or ""):
        a = [float(x) for x in re.split(r"[\s,]+", args.strip()) if x]
        if name == "translate":
            t = t.translate(a[0], a[1] if len(a) > 1 else 0)
        elif name == "rotate":
            if len(a) == 3:
                t = t.translate(a[1], a[2]).rotate(math.radians(a[0])).translate(-a[1], -a[2])
            else:
                t = t.rotate(math.radians(a[0]))
        elif name == "scale":
            t = t.scale(a[0], a[1] if len(a) > 1 else a[0])
        elif name == "matrix":
            t = t.transform(a)
        else:
            raise ValueError(f"unsupported transform {name}()")
    return t


def shape_to_d(el):
    tag, g = el.tag.split("}")[-1], el.get
    if tag == "path":
        return g("d")
    if tag in ("circle", "ellipse"):
        cx, cy = num(g("cx")), num(g("cy"))
        rx = num(g("r")) if tag == "circle" else num(g("rx"))
        ry = num(g("r")) if tag == "circle" else num(g("ry"))
        return f"M{cx - rx},{cy}A{rx},{ry} 0 1 0 {cx + rx},{cy}A{rx},{ry} 0 1 0 {cx - rx},{cy}Z"
    if tag == "rect":
        x, y, w, h = num(g("x")), num(g("y")), num(g("width")), num(g("height"))
        rx, ry = g("rx"), g("ry")
        rx, ry = num(rx if rx is not None else ry), num(ry if ry is not None else rx)
        rx, ry = min(rx, w / 2), min(ry, h / 2)
        if rx <= 0 or ry <= 0:
            return f"M{x},{y}H{x + w}V{y + h}H{x}Z"
        return (f"M{x + rx},{y}H{x + w - rx}A{rx},{ry} 0 0 1 {x + w},{y + ry}"
                f"V{y + h - ry}A{rx},{ry} 0 0 1 {x + w - rx},{y + h}"
                f"H{x + rx}A{rx},{ry} 0 0 1 {x},{y + h - ry}V{y + ry}A{rx},{ry} 0 0 1 {x + rx},{y}Z")
    if tag == "line":
        return f"M{num(g('x1'))},{num(g('y1'))}L{num(g('x2'))},{num(g('y2'))}"
    if tag in ("polyline", "polygon"):
        pts = [p for p in re.split(r"[\s,]+", g("points").strip()) if p]
        pairs = [f"{pts[i]},{pts[i + 1]}" for i in range(0, len(pts) - 1, 2)]
        return "M" + "L".join(pairs) + ("Z" if tag == "polygon" else "")
    return None


def icon_layers(svg_file):
    """{alpha: pathops.Path} in SVG coordinates; alpha 1.0 is the opaque part."""
    root = ET.parse(svg_file).getroot()
    shapes = []  # (alpha, path)

    def walk(el, attrs):
        tag = el.tag.split("}")[-1]
        if tag in SKIP_TAGS:
            return
        attrs = dict(attrs)
        for k in INHERITED:
            if el.get(k) is not None:
                attrs[k] = el.get(k)
        attrs["_opacity"] = attrs["_opacity"] * num(el.get("opacity"), 1.0)
        t = attrs["_t"].transform(parse_transform(el.get("transform")))
        attrs["_t"] = t
        d = shape_to_d(el)
        if d is None:
            for child in el:
                walk(child, attrs)
            return

        def build(fill_type):
            p = pathops.Path(fillType=fill_type)
            parse_path(d, TransformPen(p.getPen(), t))
            return p

        if attrs.get("fill", "black") != "none":
            evenodd = attrs.get("fill-rule") == "evenodd"
            p = build(pathops.FillType.EVEN_ODD if evenodd else pathops.FillType.WINDING)
            shapes.append((attrs["_opacity"] * num(attrs.get("fill-opacity"), 1.0), p))
        width = num(attrs.get("stroke-width"), 1.0)
        if attrs.get("stroke", "none") != "none" and width > 0:
            a, b, c, dd = t[:4]
            if abs(abs(a * dd - b * c) - 1) > 1e-3:
                raise ValueError(f"{svg_file}: stroke under a scaling transform isn't supported")
            p = build(pathops.FillType.WINDING)
            p.stroke(width, CAPS[attrs.get("stroke-linecap", "butt")],
                     JOINS[attrs.get("stroke-linejoin", "miter")], num(attrs.get("stroke-miterlimit"), 4))
            p.convertConicsToQuads(0.002)
            shapes.append((attrs["_opacity"] * num(attrs.get("stroke-opacity"), 1.0), p))

    walk(root, {"_t": Transform(), "_opacity": 1.0})
    by_alpha = {}
    for alpha, p in shapes:
        alpha = round(min(max(alpha, 0.0), 1.0), 2)
        if alpha > 0:
            by_alpha.setdefault(alpha, []).append(p)
    layers = {a: union(ps) for a, ps in by_alpha.items()}
    return {a: p for a, p in layers.items() if not_empty(p)}


STATS = {"overlapping": []}


def not_empty(p):
    # by size, not area: an even-odd path of two opposite rectangles has a signed area of 0
    x0, y0, x1, y1 = p.bounds
    return x1 - x0 > 1e-6 and y1 - y0 > 1e-6


class _Edges(BasePen):
    """Flattens a path into line segments (x0, y0, x1, y1)."""

    def __init__(self):
        super().__init__(None)
        self.edges = []
        self.start = None

    def _moveTo(self, p):
        self.start = p

    def _lineTo(self, p):
        self.edges.append((*self._getCurrentPoint(), *p))

    def _curveToOne(self, p1, p2, p3):
        p0 = self._getCurrentPoint()
        prev = p0
        for i in range(1, 9):
            t = i / 8
            mt = 1 - t
            pt = tuple(mt ** 3 * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t ** 3 * d
                       for a, b, c, d in zip(p0, p1, p2, p3))
            self.edges.append((*prev, *pt))
            prev = pt

    def _qCurveToOne(self, p1, p2):
        p0 = self._getCurrentPoint()
        prev = p0
        for i in range(1, 9):
            t = i / 8
            mt = 1 - t
            pt = tuple(mt * mt * a + 2 * mt * t * b + t * t * c for a, b, c in zip(p0, p1, p2))
            self.edges.append((*prev, *pt))
            prev = pt

    def _closePath(self):
        if self._getCurrentPoint() != self.start:
            self._lineTo(self.start)

    _endPath = _closePath  # filling closes open contours too


# Sample points for coverage checks: a 48x48 grid, nudged off round coordinates.
_G = (np.arange(48) + 0.5) * (VIEWBOX / 48) + 0.0137


def coverage(path):
    """Which grid points the path fills (with its own fill rule), computed without Skia: a scanline
    per grid row, summing the direction of every edge crossing to the right of each point."""
    pen = _Edges()
    path.draw(pen)
    if not pen.edges:
        return np.zeros((48, 48), bool)
    x0, y0, x1, y1 = (c[:, None] for c in np.array(pen.edges).T)
    up = (y0 <= _G) & (y1 > _G)  # edges x rows
    down = (y1 <= _G) & (y0 > _G)
    edge, row = np.nonzero(up | down)
    dy = (y1 - y0)[edge, 0]
    x = x0[edge, 0] + (_G[row] - y0[edge, 0]) * (x1 - x0)[edge, 0] / dy
    direction = np.where(up[edge, row], 1, -1)
    winding = np.zeros((48, 48), int)
    np.add.at(winding, row, (x[:, None] > _G) * direction[:, None])
    return winding % 2 == 1 if path.fillType == pathops.FillType.EVEN_ODD else winding != 0


def differs(path, expected):
    """True if the path covers a grid point differently from `expected`, ignoring points next to an
    edge of `expected` (curves are flattened, so those may go either way)."""
    e = np.pad(expected, 1, mode="edge")
    settled = (e[1:-1, 1:-1] == e[:-2, 1:-1]) & (e[1:-1, 1:-1] == e[2:, 1:-1]) \
        & (e[1:-1, 1:-1] == e[1:-1, :-2]) & (e[1:-1, 1:-1] == e[1:-1, 2:])
    return bool(np.any((coverage(path) != expected) & settled))


def union(paths):
    """Union of paths (any fill rule) as one clockwise nonzero path.

    Skia's path ops occasionally return a broken result without raising (strokes meeting at a cusp,
    four leaves sharing one point), so every result is checked against the parts' own coverage on a
    sample grid, and a failed operation is retried on a copy rotated by a hair (which avoids the
    degenerate case) and rotated back. If nothing matches, the parts are kept as overlapping contours
    that all turn the same way, which nonzero filling (every font renderer) draws correctly."""
    paths = [p for p in paths if not_empty(p)]
    if not paths:
        return pathops.Path()
    covs = [coverage(p) for p in paths]
    truth = np.logical_or.reduce(covs)

    def robust(operation, inputs, expected):
        for angle in (0, 1e-6, -3e-5, 1e-3):
            t = Transform().rotate(angle)
            try:
                out = operation([rotated(p, t) for p in inputs] if angle else inputs)
            except pathops.PathOpsError:
                continue
            out = rotated(out, t.inverse()) if angle else out
            if not differs(out, expected):
                return out
        return None

    def simplify(ins):
        return pathops.simplify(ins[0], fix_winding=True, clockwise=True)

    def iterative_union(ins):
        out = pathops.Path()
        for p in ins:
            out = pathops.op(out, p, pathops.PathOp.UNION, fix_winding=True, clockwise=True)
        return out

    parts = []
    for p, cov in zip(paths, covs):
        clean = robust(simplify, [p], cov)
        if clean is None:
            if p.fillType != pathops.FillType.WINDING:
                print(f"  ⚠ {CURRENT[0]}: couldn't convert an even-odd shape, check it")
            clean = p  # a raw stroke outline or an earlier overlay: nonzero already draws it right
        parts.append(clean)
    if len(parts) == 1:
        return parts[0]
    out = robust(iterative_union, parts, truth)
    if out is not None:
        return out
    overlay = pathops.Path()
    for p in parts:
        p.draw(overlay.getPen())
    STATS["overlapping"].append(CURRENT[0])
    if differs(overlay, truth):
        print(f"  ⚠ {CURRENT[0]}: outline may differ from the SVG, check it")
    return overlay


def rotated(path, t):
    out = pathops.Path(fillType=path.fillType)
    path.draw(TransformPen(out.getPen(), t))
    return out


CURRENT = [""]  # icon being built, for the overlap report


def to_glyph(path):
    pen = TTGlyphPen(None)
    s = UPM / VIEWBOX  # SVG is y-down 0..18; the font is y-up with the baseline DESCENT above the box bottom
    path.draw(TransformPen(Cu2QuPen(pen, max_err=1.0, reverse_direction=True), (s, 0, 0, -s, 0, UPM - DESCENT)))
    return pen.glyph()


def glyph_name(icon):
    return "i_" + icon.replace("-", "_")


def find_icons(icons_dir):
    """{style: {name: svg path}}"""
    out = {}
    for style_dir in sorted(p for p in icons_dir.iterdir() if p.is_dir()):
        out[style_dir.name] = {f.stem: f for f in sorted(style_dir.glob("*/*.svg"))}
    return out


def next_codepoint(used):
    for lo, hi in PUA_RANGES:
        for cp in range(max([lo] + [u + 1 for u in used if lo <= u <= hi]), hi + 1):
            if cp not in used:
                return cp
    raise RuntimeError("out of Private Use Area code points")


def assign_codepoints(file, names, aliases):
    """Load icons/codepoints.json, give new icons the next free code point. Returns (map, added)."""
    data = json.loads(file.read_text(encoding="utf-8")) if file.exists() else {}
    cps = {k: int(v, 16) for k, v in data.items()}
    added = []
    for name in sorted(names):
        if name in cps:
            continue
        # A renamed icon keeps its old code point, so fonts already in use keep showing it.
        old = next((o for o, n in sorted(aliases.items()) if n == name and o in cps), None)
        cps[name] = cps[old] if old else next_codepoint(set(cps.values()))
        added.append(name)
    live = [cps[n] for n in names]
    if len(live) != len(set(live)):
        raise RuntimeError(f"{file}: two icons share a code point")
    return cps, added


def write_codepoints(file, cps):
    ordered = dict(sorted(cps.items(), key=lambda kv: (kv[1], kv[0])))
    file.write_text(json.dumps({k: f"{v:04x}" for k, v in ordered.items()}, indent=2) + "\n",
                    encoding="utf-8", newline="\n")


def ligature_feature(names_to_glyph):
    """One lookup, so the longest name at a position always wins ("heart-plus" over "heart"),
    split into subtables by first letter: one subtable would overflow its 16-bit offsets."""
    by_first = {}
    for name in names_to_glyph:
        by_first.setdefault(name[0], []).append(name)
    lines, size = [], 0
    for first in sorted(by_first):
        group = sorted(by_first[first], key=lambda n: (-len(n), n))
        if size and size + len(group) > 250:
            lines.append("  subtable;")
            size = 0
        size += len(group)
        lines += [f"  sub {' '.join(LETTERS[c] for c in n)} by {names_to_glyph[n]};" for n in group]
    # rlig as well as liga: apps (Figma included) let people switch liga off.
    return ("languagesystem DFLT dflt;\nlanguagesystem latn dflt;\n"
            "lookup names {\n" + "\n".join(lines) + "\n} names;\n"
            "feature liga { lookup names; } liga;\nfeature rlig { lookup names; } rlig;\n")


def build_font(style, icons, cps, aliases, version, out_dir):
    order = [".notdef", "space"] + list(LETTERS.values())
    empty = TTGlyphPen(None).glyph()
    glyphs = {g: empty for g in order}
    # Letters are blank and zero-width: typing shows nothing until the name matches an icon.
    advance = {".notdef": UPM, "space": UPM // 4, **{g: 0 for g in LETTERS.values()}}
    cmap = {0x20: "space", **{ord(c): g for c, g in LETTERS.items()}}
    color_glyphs = {}
    ligatures = {}

    for name in sorted(icons):
        gname = glyph_name(name)
        CURRENT[0] = f"{style}/{name}"
        layers = icon_layers(icons[name])
        if not layers:
            raise ValueError(f"{icons[name]}: nothing to draw")
        if list(layers) == [1.0]:
            glyphs[gname] = to_glyph(layers[1.0])
        else:
            solid = [a for a in layers if a >= 0.5]
            glyphs[gname] = to_glyph(layers[1.0] if solid == [1.0] else union(
                [layers[a] for a in solid] or layers.values()))
            paints = []
            for alpha in sorted(layers):  # fainter layers first, the opaque one on top
                lname = f"{gname}.a{round(alpha * 100)}"
                if solid == [1.0] and alpha == 1.0:
                    # same outline as the fallback glyph: reference it instead of storing it twice
                    pen = TTGlyphPen(glyphs)
                    pen.addComponent(gname, (1, 0, 0, 1, 0, 0))
                    glyphs[lname] = pen.glyph()
                else:
                    glyphs[lname] = to_glyph(layers[alpha])
                order.append(lname)
                paints.append({
                    "Format": ot.PaintFormat.PaintGlyph, "Glyph": lname,
                    "Paint": {"Format": ot.PaintFormat.PaintSolid, "PaletteIndex": FOREGROUND, "Alpha": alpha},
                })
            color_glyphs[gname] = {"Format": ot.PaintFormat.PaintColrLayers, "Layers": paints}
        order.append(gname)
        cmap[cps[name]] = gname
        ligatures[name] = gname
    for old, new in aliases.items():
        if new in icons and old not in icons:
            ligatures[old] = glyph_name(new)

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    glyf = fb.font["glyf"]
    metrics = {}
    for g in order:
        glyf[g].recalcBounds(glyf)
        metrics[g] = (advance.get(g, UPM), glyf[g].xMin if glyf[g].numberOfContours else 0)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=UPM - DESCENT, descent=-DESCENT)
    family = f"Healing Icons {STYLE_NAMES.get(style, style.title())}"
    ps = family.replace(" ", "")
    fb.setupNameTable({
        "familyName": family,
        "styleName": "Regular",
        "uniqueFontIdentifier": f"{ps}-Regular;{version}",
        "fullName": family,
        "psName": f"{ps}-Regular",
        "version": f"Version {version}",
        "copyright": "Healing Icons",
        "manufacturer": "Healing Icons",
        "vendorURL": "https://healing-icons.vercel.app",
        "licenseDescription": "MIT License",
        "licenseInfoURL": "https://opensource.org/licenses/MIT",
    })
    fb.setupOS2(version=4, sTypoAscender=UPM - DESCENT, sTypoDescender=-DESCENT, sTypoLineGap=0,
                usWinAscent=UPM - DESCENT, usWinDescent=DESCENT, achVendID="HICN", fsType=0,
                fsSelection=0x40 | 0x80)  # REGULAR | USE_TYPO_METRICS
    fb.setupPost()
    major, minor = (int(x) for x in version.split(".")[:2])
    fb.font["head"].fontRevision = major + minor / 1000
    fb.font["OS/2"].recalcUnicodeRanges(fb.font)
    if color_glyphs:
        fb.font["CPAL"] = buildCPAL([[(0.0, 0.0, 0.0, 1.0)]])
        fb.font["COLR"] = buildCOLR(color_glyphs, version=1, glyphMap=fb.font.getReverseGlyphMap())
    addOpenTypeFeaturesFromString(fb.font, ligature_feature(ligatures))

    base = out_dir / f"healing-icons-{style}"
    fb.font.save(f"{base}.ttf")
    fb.font.flavor = "woff2"
    fb.font.save(f"{base}.woff2")
    return len(icons), len(color_glyphs)


def css(styles, all_icons, cps, aliases, version):
    faces, bases = [], []
    for style in styles:
        family = f"Healing Icons {STYLE_NAMES.get(style, style.title())}"
        faces.append(
            f'@font-face {{\n  font-family: "{family}";\n  font-style: normal;\n  font-weight: 400;\n'
            f'  font-display: block;\n  src: url("healing-icons-{style}.woff2") format("woff2"),\n'
            f'    url("healing-icons-{style}.ttf") format("truetype");\n}}')
        bases.append(f'.hi-font-{style} {{ font-family: "{family}"; }}')
    sel = ",\n".join(f".hi-font-{s}" for s in styles)
    lines = [
        f"/* Healing Icons font v{version}, MIT. https://healing-icons.vercel.app/docs#font",
        " *",
        ' *   <i class="hi-font-outline hi-heart" aria-hidden="true"></i>   class per icon',
        ' *   <i class="hi-font-outline" aria-hidden="true">heart</i>       ligature: the name becomes the icon',
        " *",
        " * Size and color follow font-size and color. */",
        *faces,
        f"{sel} {{\n  display: inline-block;\n  font-style: normal;\n  font-weight: 400;\n  line-height: 1;\n"
        "  letter-spacing: normal;\n  text-transform: none;\n  white-space: nowrap;\n  word-wrap: normal;\n"
        "  direction: ltr;\n  font-feature-settings: \"liga\", \"rlig\";\n  -webkit-font-smoothing: antialiased;\n"
        "  -moz-osx-font-smoothing: grayscale;\n  text-rendering: optimizeLegibility;\n}",
        *bases,
    ]
    names = sorted(set().union(*all_icons.values()))
    for name in names:
        lines.append(f'.hi-{name}::before {{ content: "\\{cps[name]:x}"; }}')
    for old, new in sorted(aliases.items()):
        if new in cps and old not in names:
            lines.append(f'.hi-{old}::before {{ content: "\\{cps[new]:x}"; }} /* renamed to {new} */')
    return "\n".join(lines) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("icons_dir", type=Path)
    ap.add_argument("out_dir", type=Path)
    ap.add_argument("--version", required=True)
    ap.add_argument("--styles", help="comma-separated, default: all")
    ap.add_argument("--no-write-codepoints", action="store_true",
                    help="don't update icons/codepoints.json (new icons still get a code point in this build)")
    args = ap.parse_args()

    all_icons = find_icons(args.icons_dir)
    names = set().union(*all_icons.values())
    bad = sorted(names & RESERVED)
    if bad:
        sys.exit(f"✖ icon name(s) clash with CSS classes of the font/animations: {', '.join(bad)}")
    aliases_file = args.icons_dir / "aliases.json"
    aliases = json.loads(aliases_file.read_text(encoding="utf-8")) if aliases_file.exists() else {}

    cp_file = args.icons_dir / "codepoints.json"
    cps, added = assign_codepoints(cp_file, names, aliases)
    if added:
        print(f"{len(added)} new code point(s): {', '.join(added[:10])}{' …' if len(added) > 10 else ''}")
        if not args.no_write_codepoints:
            write_codepoints(cp_file, cps)
            print(f"  updated {cp_file} (commit it)")

    styles = [s for s in STYLE_ORDER if s in all_icons] + sorted(set(all_icons) - set(STYLE_ORDER))
    if args.styles:
        styles = [s for s in styles if s in args.styles.split(",")]
    args.out_dir.mkdir(parents=True, exist_ok=True)
    for style in styles:
        count, colored = build_font(style, all_icons[style], cps, aliases, args.version, args.out_dir)
        print(f"✓ {style}: {count} icons ({colored} with see-through layers)")
    if STATS["overlapping"]:
        print(f"  {len(STATS['overlapping'])} part(s) kept as overlapping contours (path ops failed): "
              f"{', '.join(sorted(set(STATS['overlapping']))[:20])}")
    (args.out_dir / "healing-icons.css").write_text(
        css(styles, {s: all_icons[s] for s in styles}, cps, aliases, args.version), encoding="utf-8", newline="\n")
    (args.out_dir / "codepoints.json").write_text(
        json.dumps({n: f"{cps[n]:04x}" for n in sorted(names)}, indent=1) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
