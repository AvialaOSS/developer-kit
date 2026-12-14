---
name: ald-align
description: ALD Design System designer workflow — align Figma component/variable changes into the TC Workspace (Base), write back and bind Figma layers, then launch or hand off an independent Devkit Spiral task. Use when an ALD designer creates/modifies Base components or changes Base variables in Figma.
audience: designer
---

# ALD Align (Base full loop)

For **ALD Design System designers**: Figma component/variable changes → TC
Workspace (Base) draft → Git-protected export/commit → Figma writeback + layer
binding → an **independent** Devkit Spiral session for the React side.

Business-theme-only changes belong to `themecat-sync`, not here.

## Prerequisites

- ThemeCat Companion at `127.0.0.1:4318` (`--base-url` / `$THEMECAT_COMPANION_URL`).
- Figma MCP (`get_design_context`, `get_variable_defs`, `get_metadata`,
  `get_screenshot`; `use_figma` for writes).
- Node.js ≥ 20. Helper scripts are zero-dependency ESM and work identically in
  Bash, Zsh, and Windows PowerShell.
- Run commands from this skill's directory (or prefix paths with the skill's
  installed folder — never rely on shell `~` expansion in Windows PowerShell).

**Never read `packages/tokens/source/theme-engine/ald.project.json` (1MB+)
directly into LLM context.** Always query it through
[token-helper.mjs](./scripts/token-helper.mjs) (auto-discovers from any Devkit
worktree/subdirectory, or pass `--project <path>` / `$THEMECAT_PROJECT_PATH` /
`$DEVKIT_ROOT`).

## Workflow

### 1. Inspect Figma and the Base environment

- Figma: `get_design_context`, `get_variable_defs`, `get_metadata`,
  `get_screenshot` on the target node.
- Companion + Git + Base:

```bash
node scripts/ald-align.mjs inspect --workspace <id>
```

`inspect` reports Companion health, workspaces, Git status, the Figma proposal
ledger, a Base project summary, and an `issues` list. Triage every issue before
proceeding:

- **Dual-file assistants**: both a **Color** and a **Components** assistant must
  be bound and cross-linked. `missing-*-assistant` / `dual-file-link-mismatch`
  → fix bindings via `/sync/assistants/select` before any writeback.
- **Stale `boundThemeId`** (`stale-bound-theme`): the bound theme no longer
  exists — rebind, do not write.
- **Duplicate remote collections** (`duplicate-remote-collection`): old + new
  linked libraries sharing a name must be collapsed onto the canonical
  collection, otherwise aliases end up `blocked (unbound-alias-target)`.
- **`unbound-alias-target`**: an alias points at a missing token/collection.
  Fix the binding or the target before drafting.
- **Float tolerance**: Figma round-trips floats; compare channel/number values
  with `1e-5` tolerance (`nearlyEqual` in `token-helper.mjs`), never `===`.
- **Stale ledger** (`stale-ledger-entry`): entries written with `ignoreLedger`
  are stale. Re-prepare the capture (`POST /workspaces/:id/figma/proposals`
  with `ignoreLedger: true` resets the ledger) instead of trusting them.
- **`main-branch-dirty` / `source-changed`**: resolve before Git actions.

### 2. Token lookup and component-level drafting

Look up existing tokens (read-only):

```bash
node scripts/token-helper.mjs summary
node scripts/token-helper.mjs search --query background --collection colorSystem
node scripts/token-helper.mjs list-component --component button
```

If the Figma component lacks component-level bindings (raw values or direct
semantic tokens), draft a structured component-level token list following the
ALD taxonomy **`[component, category, variant, slot-state]`** in the
**`componentToken`** collection, `layer: "component"`, aliasing existing
`colorSystem` / `control` / `numbers` / `fontWeight` / `specialEffect` /
`basicEffect` tokens:

```bash
node scripts/token-helper.mjs draft --spec spec.json
# spec: {"component":"button","tokens":[
#   {"path":["button","color","primary","background-hover"],"type":"color",
#    "alias":"colorSystem/brand/6","alpha":0.72}]}   # optional alpha (0..1) -> colorWithAlpha
```

`draft` validates paths, alias targets, type/unit compatibility, and CSS-name
collisions against the real Base project, and emits valid `TokenProject`
entries (`valuesByMode` filled for every collection mode). Merge the emitted
tokens into a copy of the workspace project (fetched via
`GET /workspaces/:id` — keep it in a file, not in context) to build the draft
project JSON.

### 3. Single confirmation gate

Show one concise summary and **wait for exactly one confirmation**:

- drafted/changed tokens (path → alias/literal),
- Workspace draft diff (token-level, not the full JSON),
- target Git branch (`feat/ald-<component>` if currently on `main`),
- Figma layer bindings to apply,
- **Figma Library Publish preference** (when cross-file library publish is
  needed, because Figma's Plugin/REST APIs cannot publish a Team Library): ask
  upfront whether to let available browser automation inspect the Publish modal
  and click **Publish** (pausing if unrelated changes appear), or to publish
  manually in the Figma UI,
- downstream Spiral task summary (task type + component).

No writes before the confirmation; no second confirmation after it.

### 4. Execute the full loop (after confirmation)

```bash
# a. Workspace draft (preserves expectedRevision; 409 draft-changed → reload, re-diff)
node scripts/ald-align.mjs apply-draft --workspace <id> --file draft-project.json
#    alternative: --proposal <proposalId> --accept-keys <k1,k2>  (accept a prepared Figma proposal)

# b. Main-branch protection (no-op when already on a feature branch)
node scripts/ald-align.mjs protect-branch --workspace <id> --branch "feat/ald-<component>"

# c. Export Base + commit (prepare/execute with confirm:true; canonical paths only)
node scripts/ald-align.mjs export-and-commit --workspace <id> \
  --message "feat(tokens): align <component> component tokens with Figma"

# d. Push variable updates back to Figma via the Companion assistant (existing variables)
#    or create net-new library variables in Token/Color via use_figma
node scripts/ald-align.mjs write-figma --file-id <figmaFileId> --file updates.json
```

If cross-file library publishing is required before `Components` can bind the
new/updated variables:

- **Tier A — Automated browser publish** (when the user approved automation
  upfront AND the active client has browser automation such as Antigravity
  `browser` subagent, Chrome DevTools MCP, or Playwright MCP): open the source
  library file (`Token` / `Color`), inspect the Publish modal's pending change
  list (pause & ask if unexpected unrelated changes exist), click **Publish**,
  and verify the `"Successfully published library updates"` confirmation.
- **Tier B — Manual publish fallback** (no browser automation or user chose
  manual): pause and give the user a 2-step checklist naming the exact library
  file (`Token` / `Color`) to publish in Figma UI before continuing.

Then import & bind the new/updated component-level variables onto the Figma
component layers via Figma MCP `use_figma` (if your client has `figma-use` /
`figma-generate-library` skills installed, load them first; otherwise follow
these guardrails: bind strictly by verified collection/variable keys, compare
numeric values with `1e-5` tolerance, never mutate unrelated collections or
modes, and verify every binding afterwards with `get_variable_defs`).

Git plans expire after 10 minutes and are single-use; on `plan-expired` /
`plan-consumed` / `head-changed`, prepare again. Never run raw `git` commands
against the Base worktree — always use the Companion Git actions.

### 5. Launch or hand off the independent Devkit Spiral session

Fire-and-forget — this agent does **not** manage or poll the new session.

```bash
node scripts/dispatch-spiral.mjs --spec spiral-spec.json --target auto \
  --title "Spiral: modify-component button"
```

`--target auto` adapts to the active client:

- **Antigravity** (when `$ANTIGRAVITY_LS_ADDRESS` is set): calls
  `CreateConversation` directly.
- **Any other client** (Claude Code, Codex CLI, Cursor, Windsurf, etc.): writes
  a self-contained handoff prompt to `.spiral-handoffs/<component>-<timestamp>.md`,
  attempts best-effort clipboard copy, and prints ready-to-run next commands.
- You can also force `--target claude`, `--target codex`, `--target handoff-file`,
  `--target clipboard`, or `--dry-run`.

The generated prompt injects: Figma URL(s) + node IDs, `taskType`
(`new-component` | `modify-component` | `token-change`), the drafted/committed
token mapping table, the target Git branch, and the Devkit requirements
(`skills/spiral-component/SKILL.md`, `skills/spiral-tokens-css/SKILL.md`,
`skills/spiral-changelog/SKILL.md`, `pnpm check:hygiene`,
`pnpm typecheck && pnpm lint && pnpm build`, and headless visual self-check).

## Verify

1. `inspect` again: no new issues; workspace `hasChanges: false` after export.
2. Git status shows the feature branch and the Base commit.
3. `write-figma` reports `appliedCount`; Figma `get_variable_defs` shows the
   new bindings.
4. `dispatch-spiral` returned a conversation id or wrote the handoff file. Do
   not wait on the Spiral session from here.

## Forbidden

- Reading the full Base project JSON into LLM context.
- Writing the workspace, Git, or Figma before the single confirmation gate.
- Committing Base changes on `main`.
- Raw `git` writes in the Base worktree (Companion Git actions only).
- Polling or managing the dispatched Spiral session.
