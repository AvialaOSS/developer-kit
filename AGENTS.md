# Spiral — Agent Instructions

> **Audience: maintainers only.** This file is for agents changing components, tokens, icons, or release tooling **inside** this monorepo (developer-kit).
>
> **App / consumer agents:** stop here and open [`CONSUMER.md`](./CONSUMER.md) instead — install, one `styles.css` import, `ThemeProvider`, and Hello Button. Do not follow playground, changeset, or `icons:export` flows when consuming the published packages.
>
> Acceptance probes (maintainer vs consumer): [`docs/acceptance-probes.md`](./docs/acceptance-probes.md).

Spiral (v4, `next` channel) is the **Aviala Design** React component library. It publishes three packages under the `@aviala-design` scope and two private apps for development and documentation.

## Monorepo layout

```
spiral/
├── packages/
│   ├── ui/          → @aviala-design/spiral    React component library (@ui-sdk/core + @ui-sdk/react)
│   ├── icons/       → @aviala-design/icons     SVG icon pipeline (Figma → SVGR → React)
│   └── tokens/      → @aviala-design/tokens    CSS variables, theme engine, ThemeCat runtime
├── apps/
│   ├── playground/  → @spiral/playground       Vite dev app for manual component & theme testing
│   └── docs/        → @spiral/docs             Storybook (component documentation)
├── scripts/         → Figma export, ALD sync, next docs builder, hygiene guard, skill installer
├── skills/          → Shared agent skills (SKILL.md format, single source of truth)
├── .cursor/skills/  → Thin Cursor redirectors pointing to skills/
├── .claude/skills/  → Thin Claude Code redirectors pointing to skills/
├── docs/archive/    → Completed historical v3 audit & 2026-09 migration records
└── .changeset/      → Pending changesets for next release
```

## Package responsibilities

| Package           | Source root            | Role                                                                                                                                                                                                                                                                                                                                |
| ----------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/ui`     | `packages/ui/src/`     | React `>=19` components (`@ui-sdk/core` + `@ui-sdk/react`, Radix-free). Flat layout: `components/{name}.tsx` + `{name}.stories.tsx`. Compound components use subfolders (`date-picker/`, `color-picker/`, `time-picker/`, `video/`). Main exports go through `src/index.ts`; form bindings live on `src/form.ts` (`/form` subpath). |
| `packages/icons`  | `packages/icons/src/`  | React icon components generated from Figma SVGs. `src/components/` holds one component per icon; `src/catalog.ts` is the barrel. `scripts/build-icons.mjs` drives SVGR.                                                                                                                                                             |
| `packages/tokens` | `packages/tokens/src/` | CSS variables, ThemeCat-compatible `TokenProject` / `ThemePackage` engine (`src/engine/`), and precompiled styles. `src/semantic/` holds per-component effect CSS. `source/theme-engine/ald.project.json` is the canonical ALD token project; `source/ald/` holds legacy ALD exports.                                               |
| `apps/playground` | `apps/playground/src/` | Vite + React sandbox. Imports all three packages for interactive testing (incl. ThemePackage preview).                                                                                                                                                                                                                              |
| `apps/docs`       | `apps/docs/`           | Storybook 8. Stories live alongside components in `packages/ui/src/components/`.                                                                                                                                                                                                                                                    |

## Key commands

```bash
# Full monorepo
pnpm build              # turbo run build (all packages)
pnpm dev                # turbo run dev (all packages, watch mode)
pnpm typecheck          # turbo run typecheck
pnpm lint               # turbo run lint && eslint scripts eslint.config.mjs
pnpm format:check       # prettier --check .
pnpm test               # turbo run test (tokens node:test + ui vitest)
pnpm check:hygiene      # cross-platform class↔CSS, color, SVG, /form, skills, and doc contract checks

# Per-package (filter)
pnpm --filter @aviala-design/spiral build
pnpm --filter @aviala-design/spiral smoke:styles
pnpm --filter @spiral/docs dev          # Storybook on :6006
pnpm --filter @spiral/playground dev    # Vite playground on :5173

# v4 standalone docs & skills
node scripts/build-next-docs.mjs --out docs-next-dist
pnpm skills:install     # sync skills/ to Antigravity, Claude Code, Cursor, Codex global dirs

# Icons (Figma pipeline — requires FIGMA_ACCESS_TOKEN in .env.local)
pnpm icons:export       # Figma → raw SVGs
pnpm icons:export:dry   # export dry run (no writes to raw/)
pnpm icons:build        # raw SVGs → React components (full replace, drops orphans)
pnpm icons:build:merge  # regenerate only icons present in raw/ (use after a filtered export)
pnpm icons:sync         # export + build + release build

# Release
pnpm changelog:check    # verify UI changesets & component changelogs pair up
pnpm version:packages   # changeset version + stamp changelogs
pnpm release:publish    # build all + changeset publish
```

## Agent skills

`skills/` is the **single source of truth** for all agent skills. Each skill is a folder containing a `SKILL.md` file (YAML frontmatter + Markdown instructions) plus optional `scripts/` resources.

`.cursor/skills/` and `.claude/skills/` contain thin **redirector** files — they carry the `name` + `description` frontmatter that tools need for discovery, then point the agent to `skills/{name}/SKILL.md` for the full instructions.

When editing skills, always edit the file in `skills/` — keep `.cursor/skills/` and `.claude/skills/` frontmatter in sync (enforced by `pnpm check:hygiene`). Run `pnpm skills:install` to sync skills into user-global client folders (`~/.agents/skills`, `~/.claude/skills`, `~/.cursor/skills`, `~/.codex/skills`).

| Skill                  | Audience   | Purpose                                                           |
| ---------------------- | ---------- | ----------------------------------------------------------------- |
| `spiral-component`     | maintainer | How to add/modify components aligned with Figma                   |
| `spiral-coding-tone`   | maintainer | Naming, comments, token usage, commit conventions                 |
| `spiral-changelog`     | maintainer | Changelog + changeset workflow                                    |
| `spiral-theme`         | maintainer | Theme engine, `ThemeProvider`, `defineTheme`, `applyProjectTheme` |
| `aviala-design-system` | maintainer | Design system reference (Figma files, semantic steps)             |
| `spiral-icons`         | maintainer | Icon pipeline usage                                               |
| `spiral-tokens-css`    | maintainer | Semantic effects CSS, class↔CSS sync, aggregate `styles.css`      |
| `spiral-consume`       | consumer   | npm install path only — see also `CONSUMER.md`                    |
| `ald-align`            | designer   | ALD Base Figma ↔ ThemeCat Workspace ↔ Git ↔ Spiral handoff        |
| `themecat-sync`        | designer   | Business-theme Figma ↔ ThemeCat `ThemePackage` overlay sync       |

## Coding conventions

- **Language**: English comments, English commit messages. Scopes: `feat(ui):`, `fix(ui):`, `fix(tokens):`, `fix(playground):`, `chore:`, `docs:`.
- **Styling**: CSS variables from `@aviala-design/tokens` only. No hardcoded hex/rgb colors.
- **Icons**: `@aviala-design/icons` only. No `lucide-react`, no inline SVG.
  - Exempt (structure-coupled graphics, not icons) — **9 files, 9 occurrences**, all under `packages/ui/src/components/`. These SVGs are driven by component geometry (masks, animated paths, sized pointers) and cannot be replaced by catalog icons:

    | File                                     | Occurrences | Why it stays inline                                                       |
    | ---------------------------------------- | ----------- | ------------------------------------------------------------------------- |
    | `checkbox-check-icon.tsx`                | 1           | Checkmark path is stroke-dash animated with the checkbox state            |
    | `loading.tsx`                            | 1           | `<mask>` that clips the conic-gradient spinner                            |
    | `overlay-pointer.tsx`                    | 1           | Arrow geometry is recomputed from overlay placement/size                  |
    | `progress.tsx`                           | 1           | Track/indicator geometry follows the measured bar                         |
    | `tab.tsx`                                | 1           | Active-tab notch shape depends on adjacent tab widths                     |
    | `video/animated-icon-markup/next.ts`     | 1           | next animation markup injected at runtime with `__UID__` substitution     |
    | `video/animated-icon-markup/pause.ts`    | 1           | pause animation markup injected at runtime with `__UID__` substitution    |
    | `video/animated-icon-markup/play.ts`     | 1           | play animation markup injected at runtime with `__UID__` substitution     |
    | `video/animated-icon-markup/previous.ts` | 1           | previous animation markup injected at runtime with `__UID__` substitution |

    This is a closed list (enforced by `pnpm check:hygiene`). Adding an inline SVG means adding a row here and updating `scripts/check-hygiene.mjs` in the same change, with the geometric reason — otherwise use a catalog icon.
- **Components**: Use `@ui-sdk/core` + `@ui-sdk/react` primitives (no `@radix-ui/*` dependencies). Use `cn()` from `src/lib/utils` for class merging and `class-variance-authority` for variant management.
- **Changelogs**: User-visible changes get a `packages/ui/changelogs/{DisplayName}.md` entry (Chinese bullets, English section titles) **and** a changeset.
- **Exports**: Public non-form components must be re-exported from `packages/ui/src/index.ts`; form bindings go in `packages/ui/src/form.ts`.

## Commit and PR conventions

- One semantic scope per commit subject, imperative mood, English: `feat(ui):`, `fix(ui):`, `fix(tokens):`, `fix(playground):`, `fix(icons):`, `refactor(ui):`, `chore:`, `docs:`.
- The subject says what changed and where. Bare status words (`Skill maintain`, `update`, `wip`, `fix`, `misc`) fail review.
- **This includes edits under `skills/`, `.cursor/skills/`, and `.claude/skills/`.**
- Breaking changes get a `!` marker and a major changeset.
- Keep unrelated cleanups out of a focused commit.

## Known pitfalls

### `react-hook-form` belongs to the `/form` subpath

`react-hook-form` is an optional peer dependency externalized by tsup.

- Form components (`Form`, `FormField`, …) are exported from `@aviala-design/spiral/form` (`packages/ui/src/form.ts`) — **not** the main entry (`packages/ui/src/index.ts`).
- Never re-export a form component from `packages/ui/src/index.ts`, and never import `react-hook-form` from any module pulled in by the main entry.
- Enforced by `pnpm check:hygiene -- --require-dist` after build (`dist/index.js` and `dist/index.cjs` must contain zero references to `react-hook-form`).

### Slider runs on `@ui-sdk/core`

`packages/ui/src/components/slider.tsx` uses the `slider` primitive from `@ui-sdk/core` while preserving Spiral's DOM contract (root `span`, direct `span` thumb wrappers, `left`/`right` or `top`/`bottom` inline positions so `packages/tokens` transitions still apply).

### Class names and CSS must stay in sync, both directions

Component class names live in `packages/ui/src` (mostly `cva` variant maps); their styles live in `packages/tokens/src`.

- A variant with no styling should map to `""`, not a semantically-empty class name.
- When you rename or add a class, update both sides in the same change.
- Deleting CSS means checking that no component still emits the selector.

## Cross-platform hygiene check

Run after any change to component classes, semantic CSS, icons, skills, or docs:

```bash
pnpm check:hygiene
# After pnpm build (also verifies dist/index.{js,cjs} form isolation):
pnpm check:hygiene -- --require-dist
```

It checks:

1. **Class ↔ CSS sync**: emitted `aviala-*` classes vs styled `packages/tokens/src/**/*.css` (allowing only the 5 documented false-positive tokens/prefixes: `aviala-design`, `aviala-theme`, `aviala-link--`, `aviala-loading-ring-`, `aviala-neutral-neutral-12`).
2. **Hardcoded colors**: no hex/rgb in `packages/ui/src/**/*.tsx` (excluding stories/tests and `color-picker/color-picker-slider.tsx`).
3. **Inline SVG whitelist**: only the 6 exempt files above.
4. **`/form` bundle isolation**: no `react-hook-form` in `dist/index.{js,cjs}`.
5. **Skills redirector sync**: `skills/` ↔ `.cursor/skills/` ↔ `.claude/skills/`.
6. **Doc contracts**: React `>=19` and v4 metadata match `packages/ui/package.json`.

## Release flow

Feature branch + changeset → merge to `next` (or `main`) → `pnpm version:packages` creates a Version PR → merge Version PR → `pnpm release:publish` publishes to npm.

## CI

GitHub Actions (`.github/workflows/`):

- **CI** (`ci.yml`): build + `check:hygiene -- --require-dist` + `build-next-docs` + `smoke:styles` + `typecheck` + `lint` + `format:check` + `test` on push/PR to `main` and `next`.
- **Pages (next docs)** (`pages-next.yml`): builds & deploys v4 docs (`index.html`, `llms.txt`, `component-catalog.json`, `props.json`, `token-index.json`) to GitHub Pages on push to `next`.
- **Icons Sync** (`icons-sync.yml`): manual Figma export → build → PR.
- **Release** (`release.yml`): changeset-based publish.

## Tech stack

- **Runtime**: React `>=19`, `@ui-sdk/core` + `@ui-sdk/react`, Tailwind CSS v4 (precompiled at build time)
- **Build**: tsup (packages), Vite (apps), Turbo (orchestration)
- **Package manager**: pnpm 9.x with workspace protocol (`packageManager: pnpm@9.15.4`)
- **TypeScript**: 5.x, strict mode, ES2022 target
- **Testing**: Vitest (`packages/ui`) + Node `node:test` (`packages/tokens`, `skills/`, `scripts/`)
- **Releases**: Changesets

## Acceptance probes

Maintainer vs consumer agent checks: [`docs/acceptance-probes.md`](./docs/acceptance-probes.md). Consumer agents use [`CONSUMER.md`](./CONSUMER.md); do not merge those flows into this file.
