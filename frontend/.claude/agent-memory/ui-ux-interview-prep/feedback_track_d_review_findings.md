---
name: Track D Code Review Findings
description: Key issues found and fixed in Track D review -- data fetching patterns, a11y gaps, header clutter, and stale closure in auto-save
type: feedback
---

Track D code review identified recurring patterns to watch for in future tracks. All issues below have been fixed as of 2026-04-15.

1. **Client-side filtering of full datasets instead of using API params** -- the company questions page was fetching ALL questions then filtering. Fixed by passing `{ company: companyName }` to `useQuestions()` and switching from slugify to encodeURIComponent/decodeURIComponent for company URL params.

**Why:** Performance degrades as data grows; slug-based reverse lookups are fragile and can collide.

**How to apply:** Before writing a `useMemo` filter, check if the API hook already accepts the relevant filter param. If so, pass it. Use `encodeURIComponent` for URL params, not custom slugify functions.

2. **Filter button groups need a11y attributes** -- plain `<button>` toggles require `role="group"`, `aria-label` on the container, and `aria-pressed` on each button. Fixed on Applications page and Company Questions page.

**Why:** Screen readers cannot determine which filter is active without these attributes.

**How to apply:** Whenever creating a toggle-style filter row with plain buttons, always add the group role and aria-pressed state.

3. **Detail page headers should contain only primary actions** -- secondary/contextual actions (Generate Cover Letter, Practice) belong near the content they relate to, not in the page header. Fixed: moved Generate Cover Letter to overview tab (near JD), Practice to questions tab.

**Why:** Header clutter competes with the primary viewing task and overflows on mobile.

**How to apply:** Apply the single-primary-action-per-screen principle. Move secondary actions to the relevant tab or section.

4. **Placeholder features should be disabled, not alert()** -- never use `window.alert` for "coming soon" features. Fixed by removing the unimplemented "Get AI Suggestions" button entirely.

**Why:** `window.alert` blocks the UI thread, cannot be styled, and is jarring for stressed users.

**How to apply:** If a feature is not ready, the button should not be interactive. Use `disabled` + tooltip or remove entirely.

5. **Stale closure in useEffect auto-save** -- the notes debounce effect captured `job` directly in closure. Fixed with `useRef` pattern for job reference.

**Why:** When `job` changes from a re-fetch, the old closure still holds the previous value, causing false-positive "changed" detection.

**How to apply:** For debounced auto-save effects, use a ref for values that should be read but not trigger the effect. Include the mutation function in the dependency array.

6. **Expand/collapse buttons need aria-expanded and aria-controls** -- QuestionCard toggle button now has `aria-expanded={expanded}` and `aria-controls={`answer-${id}`}`.

**Why:** Screen readers need to announce toggle state and link the button to the controlled content region.

**How to apply:** Any expand/collapse pattern must include aria-expanded on the trigger and a matching id/aria-controls pair on the content.
