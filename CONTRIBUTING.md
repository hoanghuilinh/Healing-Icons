# Contributing to Healing Icons

Thanks for helping out! This repo is a small monorepo:

| Path | What |
| --- | --- |
| `icons/<style>/<category>/<name>.svg` | Source icons (the single source of truth) |
| `icons/tags.json` | Search tags, shared by all styles |
| `icons/aliases.json` | Old names of renamed icons: `{ "old-name": "new-name" }` (deprecated aliases in every package; remove only in a major version) |
| `plugins/healing-icons`, `.claude-plugin/` | Claude Code plugin (skills `suggest-icon`, `add-icon`); checked by `node plugins/check.mjs` |
| `packages/healing-icons` | Core package (SVGs, metadata, sprite CLI) and the build script that also generates every component package |
| `packages/{react,vue,svelte,angular,react-native,elements}` | Component packages (`@healing-icons/*`); `dist/` is generated, runtimes live in `packages/healing-icons/src/` |
| `apps/web` | The website (Next.js): public library at `/`, admin at `/admin` |

## Setup

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # set ADMIN_PASSWORD for /admin
npm run dev                                     # builds the icons, then http://localhost:3000
```

## Before you open a pull request

```bash
npm run build       # all packages + website (same as CI)
npm run lint
npm run typecheck
npm test            # package + website tests
```

- **Package changes**: add a line under `## Unreleased` in `packages/healing-icons/CHANGELOG.md`.
  The Release workflow turns it into the version entry and the GitHub Release notes.
- **Icons**: file, style and category names are English kebab-case (`a-z`, `0-9`, `-`); every SVG needs a
  `viewBox` and must not contain scripts or event handlers. Single-color icons are switched to
  `currentColor` by the build.
- **Angular runtime**: edit `packages/healing-icons/src/angular/source/healing-icon.ts`, then run
  `node packages/healing-icons/scripts/compile-angular.mjs` and commit the compiled files.
- The website uses Next.js 16; read `node_modules/next/dist/docs/` before changing framework code.

## Releasing (maintainers)

GitHub → Actions → **Release** → Run workflow (or `gh workflow run release.yml -f bump=minor`).
It bumps the version, updates the changelog, publishes to npm via Trusted Publishing, tags the commit
and creates a GitHub Release.

VS Code extension: Actions → **Release VS Code extension** (`gh workflow run release-vscode.yml -f bump=patch`;
add `-f dry_run=true` to only test and package). It publishes to Open VSX (secret `OVSX_PAT`), tags
`vscode-vX.Y.Z` and attaches the `.vsix` to a GitHub Release; upload that file to the VS Code Marketplace at
marketplace.visualstudio.com/manage.

## License

By contributing you agree that your contributions are licensed under the [MIT License](./LICENSE).
