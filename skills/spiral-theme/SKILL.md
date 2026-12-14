---
name: spiral-theme
description: Spiral theme engine — generateTheme, applyTheme, ThemeProvider, ALD alias rules. Use when working on theming or @aviala-design/tokens.
audience: maintainer
---

# Spiral Theme

## API

```tsx
import {
  generateTheme,
  applyTheme,
  applyProjectTheme,
  presets,
} from "@aviala-design/tokens";
import { ThemeProvider, defineTheme, useTheme } from "@aviala-design/spiral";

// Built-in ALD static theme (variables already ship in @aviala-design/spiral/styles.css)
<ThemeProvider defaultMode="light" defaultPresetId="ald">
  <App />
</ThemeProvider>;

// ThemeCat 0.2.0 package (recommended for custom / business themes)
<ThemeProvider theme={omniWeb}>
  <App />
</ThemeProvider>;

// Or register multiple themes via defineTheme({ package, base })
const ocean = defineTheme({ package: themePackage, base: baseRelease });
<ThemeProvider themes={[ocean]} defaultThemeId={ocean.id}>
  <App />
</ThemeProvider>;

// Programmatic runtime vars
const vars = generateTheme({ mode: "dark", primary: "#165DFF" });
applyTheme(vars);
```

## Dynamic primary

Uses `@aviala-design/color` `palette.generate()` with **designer step map** (8/10/7/5/4/2) — not fixed palette index.

## Static ALD theme (legacy Node helper)

Node-only entry (reads `packages/tokens/source/ald/`):

```ts
import { loadAldTheme } from "@aviala-design/tokens/node";
const vars = loadAldTheme("light");
```

Browser apps use `generateTheme` / `ThemeProvider` / a single CSS import
(`@aviala-design/spiral/styles.css`, which already includes the ALD theme).
Do not use `loadAldTheme` in the browser.

## Forbidden

- Hardcoded colors in components
- Bypassing ThemeProvider in apps
- Mixing shadcn default `:root` colors without `@aviala-design/tokens`

## Verify

After modifying theme or token configuration:

1. Run `pnpm --filter @aviala-design/tokens build` — must succeed.
2. Run `pnpm --filter @spiral/playground dev` — open the playground and confirm the theme applies without console errors.
3. Inspect a rendered component in DevTools: confirm CSS custom properties from `@aviala-design/tokens` resolve to expected values (no `unset` or fallback gaps).
4. Run `pnpm typecheck` — must pass with no new errors.
