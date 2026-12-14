---
name: themecat-sync
description: Business Theme designer workflow — sync Figma component/variable edits back to a ThemeCat ThemePackage overlay via the Companion. Use when a business theme designer changes component styling or variables in Figma and wants the theme draft updated. Never touches Base.
audience: designer
---

# ThemeCat Sync (Business Theme overlay)

For **Business Theme designers** who modify components or variables in Figma and
sync the result back to ThemeCat as a **ThemePackage overlay** draft. Works with
or without a local Devkit Git clone, across any AI coding client.

## Hard boundary — Base is out of scope

This skill must **never**:

- Read-write `packages/tokens/source/theme-engine/ald.project.json`,
  `ald.authoring.json`, or any `/workspaces/*` Companion route (Base workspace).
- Run Git commands or touch `packages/ui` runtime code.
- Create net-new Base component tokens or change React component structure.

`map-tokens` below reads Base component token definitions **read-only** — that
is the only allowed contact with Base.

If the designer asks for a net-new Base component token, a taxonomy change, or
a React component change: stop and tell them to switch to **`ald-align`** (ALD
Design System workflow). Do not attempt it here.

## Prerequisites

- ThemeCat Companion running at `127.0.0.1:4318` (override with
  `--base-url` or `$THEMECAT_COMPANION_URL`).
- Figma MCP available (`get_design_context`, `get_variable_defs`,
  `get_screenshot`; `use_figma` for writes).
- Node.js ≥ 20. All helper commands are zero-dependency ESM scripts and work in
  Bash, Zsh, and Windows PowerShell (run relative to this skill's directory).

## Workflow

### 1. Inspect both sides

- Figma: `get_design_context` + `get_variable_defs` on the target component
  node; `get_screenshot` for the visual reference.
- ThemeCat:
  ```bash
  node scripts/themecat-sync.mjs status
  node scripts/themecat-sync.mjs list-themes
  node scripts/themecat-sync.mjs read-theme --id <themeId>
  ```
  (See [themecat-sync.mjs](./scripts/themecat-sync.mjs).)

### 2. Map to existing Base component tokens

If the Figma component layers lack component-level token bindings (raw values
or direct semantic tokens), look up the existing Base component tokens:

```bash
node scripts/themecat-sync.mjs map-tokens --component button
node scripts/themecat-sync.mjs map-tokens --component button --query hover --theme <themeId>
```

`map-tokens` works even if you have **not** cloned Devkit locally. It resolves
read-only Base tokens in priority order:

1. `--token-index <path|url>` / `$THEMECAT_TOKEN_INDEX_URL`
2. `--project <path>` / `$THEMECAT_PROJECT_PATH` / local `ald.project.json`
3. Companion theme snapshot (`--theme <id>` or single theme in Companion)
4. Hosted `https://avialaoss.github.io/developer-kit/token-index.json` (cached
   in temp dir; pass `--offline` to skip network)

Each match reports `id`, `path` (`component/category/variant/slot-state`),
`cssName`, `type`, and the default-mode value (alias target path or literal).
Draft a **ThemePackage override diff**: for each Figma change, pick the matching
Base component token and express the new value as an overlay entry (alias to an
existing token wherever possible, literal only when no token fits). Never
invent new Base token paths here.

### 3. Single confirmation gate

Show the designer one concise summary — a table of
`token path → old value → new value`, the target theme id, and (when cross-file
variable changes in a separate `Token`/`Color` library file must be published
before `Components` can bind them) ask **upfront** whether to let available
browser automation inspect the Publish modal and publish automatically (pausing
if unrelated changes appear) or publish manually in Figma UI — then **wait for
one explicit confirmation**. Do not write anything before it. Do not ask again
after it.

### 4. Execute after confirmation

1. Write the draft to ThemeCat:

   ```bash
   node scripts/themecat-sync.mjs save-draft --id <themeId> --file draft.json
   # draft.json = full ThemePackage, or {"package": ..., "expectedSnapshotId": ...}
   # alternative: --via import-apply  → POST /sync/import/apply
   ```

2. Optionally push variables back to Figma through the Companion assistant:

   ```bash
   node scripts/themecat-sync.mjs sync-write --file-id <figmaFileId> --file updates.json
   ```

3. If cross-file library publish is needed before binding `Components`:
   - **Tier A — Automated browser publish** (when approved upfront AND the
     active client provides browser automation such as Antigravity `browser`
     subagent, Chrome DevTools MCP, or Playwright MCP): inspect the library
     file's Publish modal, pause if unexpected unrelated changes exist, click
     **Publish**, and verify `"Successfully published library updates"`.
   - **Tier B — Manual publish fallback**: pause and give the designer the
     exact Figma library file name (`Token` / `Color`) to publish manually
     before step 4.

4. Bind the component layers in Figma via Figma MCP `use_figma` (if `figma-use`
   is installed in your client, load it first; otherwise bind strictly by
   verified variable keys, compare floats with `1e-5` tolerance, and never touch
   unrelated collections/modes). Verify bindings with `get_variable_defs`
   afterwards.

## Verify

1. `read-theme --id <themeId>` shows the new overlay values and a new snapshot.
2. `sync-write` reports `appliedCount` equal to the number of updates sent.
3. Figma `get_variable_defs` on the component shows the expected bindings.

## Forbidden

- Writing Base files, `/workspaces/*` routes, Git, or `packages/ui`.
- Hardcoded colors where an existing token alias fits.
- Writing to ThemeCat or Figma before the single confirmation gate.
