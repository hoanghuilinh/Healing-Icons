"""Checks the built fonts against /icons: every icon has a glyph with an outline, its code point
from icons/codepoints.json and a ligature for its name (and for renamed names).

usage: python check_fonts.py <icons-dir> <fonts-dir>
"""
import json
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

from build_fonts import LETTERS, STYLE_ORDER, find_icons, glyph_name


def ligature_map(font):
    """{tuple(input glyphs): output glyph} from every ligature lookup."""
    out = {}
    for lookup in font["GSUB"].table.LookupList.Lookup:
        for sub in lookup.SubTable:
            if lookup.LookupType == 7:
                sub = sub.ExtSubTable
            for first, ligs in getattr(sub, "ligatures", {}).items():
                for lig in ligs:
                    out.setdefault((first, *lig.Component), lig.LigGlyph)
    return out


def main():
    icons_dir, fonts_dir = Path(sys.argv[1]), Path(sys.argv[2])
    all_icons = find_icons(icons_dir)
    # The build's own list (it includes icons that got a code point in this build only, in CI) …
    cps = {k: int(v, 16) for k, v in json.loads((fonts_dir / "codepoints.json").read_text()).items()}
    aliases = json.loads((icons_dir / "aliases.json").read_text())
    css = (fonts_dir / "healing-icons.css").read_text(encoding="utf-8")
    errors = []
    # … must never move an icon that already has one.
    for name, cp in json.loads((icons_dir / "codepoints.json").read_text()).items():
        if name in cps and cps[name] != int(cp, 16):
            errors.append(f"{name}: code point changed from {cp} to {cps[name]:04x}")

    for style in [s for s in STYLE_ORDER if s in all_icons]:
        for ext in ("ttf", "woff2"):
            if not (fonts_dir / f"healing-icons-{style}.{ext}").exists():
                errors.append(f"missing healing-icons-{style}.{ext}")
        font = TTFont(fonts_dir / f"healing-icons-{style}.ttf")
        cmap, glyf, ligs = font.getBestCmap(), font["glyf"], ligature_map(font)
        colr = {r.BaseGlyph for r in font["COLR"].table.BaseGlyphList.BaseGlyphPaintRecord} if "COLR" in font else set()
        names = dict(all_icons[style])
        names.update({old: None for old, new in aliases.items() if new in all_icons[style]})
        for name in sorted(names):
            target = glyph_name(aliases.get(name, name) if names[name] is None else name)
            if names[name] is not None:
                if name not in cps:
                    errors.append(f"{name}: no code point")
                elif cmap.get(cps[name]) != target:
                    errors.append(f"{style}/{name}: U+{cps[name]:04X} maps to {cmap.get(cps[name])}")
                if target not in glyf or glyf[target].numberOfContours == 0:
                    errors.append(f"{style}/{name}: empty glyph")
                if f".hi-{name}::before" not in css:
                    errors.append(f"{name}: no .hi-{name} class in healing-icons.css")
            seq = tuple(LETTERS[c] for c in name)
            if ligs.get(seq) != target:
                errors.append(f"{style}/{name}: ligature gives {ligs.get(seq)}, expected {target}")
        print(f"{style}: {len(all_icons[style])} icons, {len(colr)} color glyphs")
        if f'font-family: "Healing Icons' not in css or f".hi-font-{style}" not in css:
            errors.append(f"healing-icons.css: no .hi-font-{style}")

    if errors:
        sys.exit(f"✖ {len(errors)} problem(s):\n  - " + "\n  - ".join(errors[:50]))
    print("✓ fonts match icons/")


if __name__ == "__main__":
    main()
