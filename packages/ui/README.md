# @aviala-design/spiral

Spiral — Aviala Design React component library (Radix-free, powered by `@ui-sdk/core` + `@ui-sdk/react`).

**Spiral v4 is currently published under the `next` dist-tag (experimental prerelease).**

- Docs site: <https://avialaoss.github.io/developer-kit/>
- Coding-agent guide: <https://avialaoss.github.io/developer-kit/llms.txt>

## Install

```bash
pnpm add @aviala-design/spiral@next
```

Requires **React >=19** (`react` and `react-dom` are peer dependencies). `@aviala-design/tokens` and `@aviala-design/icons` come in as dependencies — no separate install needed.

## CSS: one import, no Tailwind

```tsx
import "@aviala-design/spiral/styles.css";
```

That single file ships design tokens, component effects, the default ALD theme, and layout utilities precompiled. You do **not** need `tailwindcss` or `@source` scanning.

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

`ThemeProvider` also auto-initializes keyboard focus handling (`initKeyboardFocus`) — do not call it manually. Custom themes go through `defineTheme({ package, base })` and the `themes` registry prop, or pass a ThemeCat 0.2.0 package directly via `<ThemeProvider theme={omniWeb}>`.

## ThemeCat packages

Install a published ThemeCat 0.2.0 theme (or local `.tgz` draft) alongside Spiral v4 and pass its default export directly to `ThemeProvider`:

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

## Form subpath

Form bindings live on a separate entrypoint so the main bundle stays free of `react-hook-form`:

```bash
pnpm add react-hook-form   # peer, >=7.50
```

```tsx
import { Form, FormField } from "@aviala-design/spiral/form";
```

Do **not** import `Form` / `FormField` from the main entry.

## Machine-readable reference

The package ships a component index and a full props reference:

- `@aviala-design/spiral/component-catalog.json` — names, import paths, subparts, provider hints
- `@aviala-design/spiral/props.json` — per-component props (`name`, `type`, `defaultValue`, `required`, `description`)

Hosted copies (same data, refreshed on every `next` push):

- <https://avialaoss.github.io/developer-kit/component-catalog.json>
- <https://avialaoss.github.io/developer-kit/props.json>
- <https://avialaoss.github.io/developer-kit/token-index.json> (compact ALD component-token index)

Coding agents: start from <https://avialaoss.github.io/developer-kit/llms.txt>.

## v3 → v4 highlights

- Radix UI primitives replaced by `@ui-sdk/core` + `@ui-sdk/react` (bundled).
- React `>=19` required.
- Tokens: `--special-effort-*` renamed to `--special-effect-*`; `basicEffect` / `specialEffect` split.
- 12-step preset color palettes; `UploadList` / `UploadListItem`; `SegmentatorGroup` adds `appearance="normal"` (`"themed" | "normal"`, default `"themed"`).

## License

MIT
