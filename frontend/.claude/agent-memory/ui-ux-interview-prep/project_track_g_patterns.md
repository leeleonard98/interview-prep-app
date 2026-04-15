---
name: Track G AI Pages Patterns
description: Track G implementation patterns — grading feedback, cover letter generation, resume tuning, inline diff views
type: project
---

Track G (Frontend AI Pages) implemented 2026-04-15.

## Key Decisions

- **Question IDs are `string` throughout the frontend**, not `number` — `gradeAnswer` uses `string` for `questionId` even though backend returns a numeric `questionId` in the response.
- **Lazy per-question grading**: Results screen does NOT auto-grade all answers on mount. Each card has a "Get Feedback" button that triggers grading individually. Skipped questions disable the button with a tooltip explanation.
- **Cover Letters tab**: Added to application detail page tabs. Generate form uses `Select` (base-ui) for tone, `Textarea` for additional context with char counter. Inline expand/collapse for viewing full letter content.
- **Resume tab**: Upload via hidden file input + styled button. Tune action lives on each resume card. Diff view shows original (strikethrough/destructive bg) vs suggested (green bg) per change, plus alignment score progress bar.
- **Inline delete confirmation**: Both cover letters and resumes use a two-step inline confirm pattern (not Dialog modals) — clicking delete swaps to Confirm/Cancel buttons in-place.
- **base-ui Select `onValueChange` passes `string | null`**, not just `string`. Wrap with `(val) => setter(val ?? defaultValue)`.

**Why:** Minimalist-first — no modals for simple confirmations, no auto-triggering expensive AI calls, progressive disclosure on model answers.

**How to apply:** Future AI-powered features should follow the same lazy-trigger pattern with inline feedback panels rather than page navigations or modals.
