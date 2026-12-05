---
"@aviala-design/spiral": patch
---

Fix pickers stealing focus back to their trigger after an outside press. Popover content now uses `finalFocus="none"` and the shared `usePopupFocusReturn` helper restores trigger focus only for keyboard and imperative closes, so the editable DatePicker no longer reopens (and keeps its focus ring painted) when clicking elsewhere.