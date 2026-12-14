# Spiral — Consumer guide

**Audience: app / consumer agents only.** Use this file when installing and rendering `@aviala-design/spiral` in a product repo. Do **not** treat monorepo `AGENTS.md`, playground, changesets, or `icons:export` as part of app setup.

Human docs (Chinese): [Spiral v4 next docs](https://avialaoss.github.io/developer-kit/) · agent guide [llms.txt](https://avialaoss.github.io/developer-kit/llms.txt). Legacy v3 pages: [spiral-docs · 安装](https://github.com/AvialaOSS/avialaWebsite/blob/main/apps/spiral-docs/src/content/start/installation.mdx).

## Install

Spiral v4 is published under the `next` dist-tag (experimental prerelease) and requires **React >=19** (`react` / `react-dom` peers).

```bash
pnpm add @aviala-design/spiral@next
# npm install / yarn add also fine
```

`@aviala-design/tokens` and `@aviala-design/icons` come in as dependencies of spiral. You usually do **not** need to install them separately.

## CSS (one import, no Tailwind)

```tsx
import "@aviala-design/spiral/styles.css";
```

That single file includes design tokens, component effects, the default ALD theme, and a small set of layout utilities precompiled at package build time.

You do **not** need `tailwindcss`, `@tailwindcss/vite`, or `@source` scanning of Spiral.

Advanced: granular `*-effects.css` / `ald-theme.css` still exist on `@aviala-design/tokens` subpaths. Default path is only `styles.css`.

## Minimal app

```tsx
import "@aviala-design/spiral/styles.css";
import { ThemeProvider, Button } from "@aviala-design/spiral";

export function App() {
  return (
    <ThemeProvider defaultMode="light" defaultPresetId="ald">
      <Button mode="primary">Hello Spiral</Button>
    </ThemeProvider>
  );
}
```

`defaultPresetId="ald"` uses the built-in ALD static theme (variables are already in `styles.css`). Wrap the tree that uses Spiral components in `ThemeProvider`. `ThemeProvider` also auto-initializes `initKeyboardFocus` — do not call it manually. Custom themes: `defineTheme({ package, base })` + the `themes` registry prop.

## ThemeCat packages

The omniWeb preview includes its matching Base snapshot. Install it alongside Spiral v4 and pass its default export directly to ThemeProvider.

```bash
pnpm add @aviala-design/spiral@next @aviala-bot/omniweb@next
```

For an unpublished ThemeCat draft, install its local .tgz instead of the registry theme. The same entry point works for archives generated in the 0.2.0 format.

```tsx
import "@aviala-design/spiral/styles.css";
import { ThemeProvider, Button } from "@aviala-design/spiral";
import omniWeb from "@aviala-bot/omniweb";

export function App() {
  return (
    <ThemeProvider theme={omniWeb}>
      <Button mode="primary">Save</Button>
    </ThemeProvider>
  );
}
```

When upgrading from a 0.1.0 draft, remove the manual Base import and the call to `defineTheme`. Tools that need the raw files can still use the package's `/theme.json` and `/base-release.json` subpaths.

## Entries

| Import                       | Contents                                                  | Extra peers                       |
| ---------------------------- | --------------------------------------------------------- | --------------------------------- |
| `@aviala-design/spiral`      | Components, `ThemeProvider`, hooks (except form bindings) | `react`, `react-dom`              |
| `@aviala-design/spiral/form` | `Form`, `FormField`, …                                    | also `react-hook-form` (`>=7.50`) |

Machine index: `@aviala-design/spiral/component-catalog.json` (name, import path, provider hints). Props detail: `@aviala-design/spiral/props.json`. Hosted copies: <https://avialaoss.github.io/developer-kit/component-catalog.json>, <https://avialaoss.github.io/developer-kit/props.json>, and <https://avialaoss.github.io/developer-kit/token-index.json> (ALD component tokens).

## Common mistakes

- Forgetting `import "@aviala-design/spiral/styles.css"` → unstyled components.
- Adding Tailwind only for Spiral → unnecessary; styles ship prebundled.
- Running `icons:export`, `changeset`, or playground commands in the **app** repo → those belong to [developer-kit](https://github.com/AvialaOSS/developer-kit) maintainers (`AGENTS.md`).
- Importing `Form` / `FormField` from the main entry → use `@aviala-design/spiral/form` and install `react-hook-form`.
- Using React 18 with Spiral v4 → `react` / `react-dom` must be `>=19`.

## Next

- Docs site: [Spiral v4 next docs](https://avialaoss.github.io/developer-kit/)
- Coding agents: [llms.txt](https://avialaoss.github.io/developer-kit/llms.txt)
- Agent skill: `skills/spiral-consume` (`audience: consumer`)
