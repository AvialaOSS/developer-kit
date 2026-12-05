---
"@aviala-design/spiral": patch
---

Fix tooltip and kept-mounted popover content flashing on open. The open `data-state` is now mirrored onto the content before `@ui-sdk/core` reveals the popup, so the first painted frame runs the enter animation instead of replaying the exit animation.