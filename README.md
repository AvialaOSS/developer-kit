# Spiral

Aviala Design React component library (v4, `next` channel) powered by `@ui-sdk/core`, `@ui-sdk/react`, and `@aviala-design/tokens`.

**Using the published packages in an app?** Start at [`CONSUMER.md`](./CONSUMER.md) (one CSS import, `ThemeProvider`, no consumer Tailwind). **Changing this monorepo?** Use [`AGENTS.md`](./AGENTS.md).

## Packages

| Package                 | Description                                                          |
| ----------------------- | -------------------------------------------------------------------- |
| `@aviala-design/tokens` | Theme engine (`TokenProject` / `ThemePackage`) + design tokens (ALD) |
| `@aviala-design/icons`  | Aviala Design Icons as React SVG components                          |
| `@aviala-design/spiral` | React `>=19` components + `ThemeProvider`                            |

### `@aviala-design/spiral` entry points

| Entry                              | Contents                                                      | Required peers                                     |
| ---------------------------------- | ------------------------------------------------------------- | -------------------------------------------------- |
| `@aviala-design/spiral`            | All components, providers, and hooks except the form bindings | `react` (`>=19`), `react-dom` (`>=19`)             |
| `@aviala-design/spiral/form`       | `Form`, `FormField`, and their types                          | `react`, `react-dom`, `react-hook-form` (`>=7.50`) |
| `@aviala-design/spiral/styles.css` | Precompiled tokens, effects, ALD theme, layout utilities      | —                                                  |

`react-hook-form` is an optional peer: it is only needed when you import from
`@aviala-design/spiral/form`. The main entry never references it, so consumers
without it installed can import the package freely.

## Environment

- **Node.js** ≥ 20 (see root `engines`)
- **pnpm** `9.15.4` — enable via `corepack enable`, or install that version globally (repo `packageManager` field locks it)
- Copy `.env.example` → `.env.local` and set `FIGMA_ACCESS_TOKEN` for icon export / Figma sync scripts (optional for normal `dev` / `build`; see [docs/figma-mcp.md](docs/figma-mcp.md))

## Quick start

```bash
pnpm install
pnpm --filter @spiral/playground dev
```

No build step is needed before dev: `@aviala-design/tokens/vite-plugin` serves
the theme engine and every token stylesheet straight from source (the generated
`styles.css` / `ald-theme.css` are produced on the fly, and edits to
`packages/tokens/src/semantic/*.css` or `source/ald/**` hot-reload). Run
`pnpm build` when you need publishable `dist/` artifacts, and `pnpm check:hygiene`
to verify class↔CSS sync, colors, inline SVGs, skills, and doc contracts.

## Playground & Storybook

```bash
pnpm --filter @spiral/playground dev   # http://localhost:5173
pnpm --filter @spiral/docs dev         # Storybook 8 on http://localhost:6006
```

Both use the zero-build tokens Vite plugin and hot-reload token CSS changes.

## Documentation Sites

- **Spiral v4 (`next` channel, primary)**: built by `scripts/build-next-docs.mjs` and deployed to <https://avialaoss.github.io/developer-kit/> on every push to `next`. Includes `llms.txt`, `component-catalog.json`, `props.json`, and `token-index.json`.
- **Spiral v3 (legacy public site)**: lives at [avialaWebsite/apps/spiral-docs](../avialaWebsite/apps/spiral-docs) (`https://www.aviala.top/docs/spiral/`), consuming published v3 packages from npm.

## Skills & Designer Sync

Shared AI agent skills live in [`skills/`](./skills/) (single source of truth), with repository redirectors in `.cursor/skills/` and `.claude/skills/`.

```bash
pnpm skills:install   # sync skills/ to Antigravity, Claude Code, Cursor, and Codex global dirs
```

- **Maintainers**: `spiral-component`, `spiral-tokens-css`, `spiral-theme`, `spiral-changelog`, `spiral-icons`, `spiral-coding-tone`, `aviala-design-system`
- **Designers**: `ald-align` (Base full loop), `themecat-sync` (business theme overlay, works with or without a Devkit clone)
- **Consumers**: `spiral-consume`

## Publishing

Release uses [changesets](https://github.com/changesets/changesets) (Version PR → merge → npm publish via OIDC Trusted Publishing). **CI and Release never call Figma.**

1. Feature work → `pnpm changeset` (plus `packages/ui/changelogs/{DisplayName}.md` for user-visible UI) → PR → merge
2. Release Action opens **Version PR** (`pnpm version:packages`)
3. Merge Version PR → Release runs `pnpm release:publish`

### Icons

Sync from Figma only when icons change; commit `packages/icons/src/**` only (`raw/` stays gitignored). Full maintenance guide: [`packages/icons/README.md`](packages/icons/README.md).

```bash
pnpm icons:sync                                      # full export + build + tsup
pnpm icons:export --name=direction_arrowLeft         # then icons:build:merge for partial updates
```

CI: Actions → **Icons Sync** (`icons-sync.yml`).

## License

MIT
