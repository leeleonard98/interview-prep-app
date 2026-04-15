---
name: Track F Code Review Fixes Applied
description: Fixes applied to practice mode and settings pages — end-session flow, out-of-bounds, a11y, dark-mode, form population guard
type: feedback
---

Track F review fixes applied 2026-04-15. Key patterns to enforce going forward:

1. **End Session must show Results, not destroy state** — `completePracticeSession()` (sets `sessionComplete: true`) is the correct action for ending early. `endPracticeSession()` (nulls the session) is only for leaving Results. Always confirm destructive mid-session exits with `window.confirm`.

**Why:** Users lose all practice answers if the session is nulled mid-flow.

**How to apply:** Any future "exit mid-flow" action should transition to a summary/results state, not destroy the session outright.

2. **Never advance past the last index** — On the last question, call only `complete()`, not `advance()` then `complete()`. Out-of-bounds index causes `undefined` question flash for one render frame.

**Why:** `questions[total]` is undefined; React renders before the next state update lands.

**How to apply:** Always guard `advance()` behind `if (!isLast)` in any paginated session flow.

3. **Progress bar should be 1-indexed** — `(currentIndex + 1) / total * 100` so question 1 of 10 shows 10%, not 0%.

**Why:** 0% on the first question signals "nothing started" which is confusing.

4. **Form population useEffect needs a `hasPopulated` ref guard** — Without it, TanStack Query refetches (including post-mutation) re-run the effect and clobber in-flight user edits.

**Why:** `useEffect([profile])` fires every time the query data reference changes, including background refetches.

**How to apply:** Any form pre-populated from a query should use a `hasPopulated` ref so it only runs once.

5. **Send `null` not `undefined` for intentionally cleared fields** — `undefined` is omitted from JSON.stringify, so the server never sees the field. `null` explicitly signals "clear this field."

**Why:** PUT endpoints that ignore missing keys cannot distinguish "don't change" from "clear" when `undefined` is used.

**How to apply:** For any form that allows clearing optional fields, use `value.trim() || null` in the payload.

6. **Use semantic color tokens, never hardcoded grays** — `bg-white` -> `bg-card`, `border-gray-200` -> `border-border`, etc. This was also flagged as a Track D pattern to watch for.
