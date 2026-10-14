---
name: suggest-icon
description: Find the best Healing Icons icon for a concept or UI element ("an icon for logout", "which icon means sync?"). Use when the user asks for an icon idea, names a concept instead of an exact icon, or before adding an icon whose name you aren't sure of.
---

# Suggest a Healing Icons icon

Healing Icons has 3,500+ icons in 4 styles: `outline` (default), `outline-duo`, `fill`, `glyph-duo`. Names are English kebab-case (`arrow-left`); components are PascalCase + `Icon` (`ArrowLeftIcon`, or `Icon2fa` when the name starts with a digit).

**Never guess or invent an icon name.** Always search.

## Steps

1. Turn the request into 1–3 short English search words (the search also understands synonyms, small typos and Vietnamese). Try the concept first, then a more literal word: "logout" → `logout`, then `exit`, `door`.
2. Search:

   ```sh
   npx --yes healing-icons@latest search <words> --json --limit 8
   ```

   Inside a project that already depends on `healing-icons`, drop `@latest` so names match the installed version. Add `--style <style>` when the project uses one style.
3. If nothing fits, try different words before giving up. Browse https://healing-icons.vercel.app as a last resort.
4. Reply with your top pick and up to 3 alternatives: name, component name, the styles it exists in, and one line on why it fits. Link the pick: `https://healing-icons.vercel.app/icons/<name>`.
5. Offer to add it with `/healing-icons:add-icon <name>`.

If the result lists `aliases`, those are old names of the same icon: always recommend the current `name`.
