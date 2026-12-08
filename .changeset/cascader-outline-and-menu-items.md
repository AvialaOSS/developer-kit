---
"@aviala-design/spiral": minor
"@aviala-design/tokens": minor
---

Add Cascader trigger `appearance` (outline / no-background) with gradient outline borders, plus `CascaderItem` `variant="dangerous"`, `layout="people"` (avatar + subtitle) and a MoreFunction slot, backed by 24 new `cascaderInput` / `cascaderMenuItem` component tokens. Cascader menu items now share Select's interaction model: 250ms transitions, keyboard-only highlight, no spatial focus ring on rows, and no pointer events on disabled rows. Drop the unimplemented `"search"` value from `CascaderItemFunction`; use `CascaderSearch` at the top of the menu instead.
