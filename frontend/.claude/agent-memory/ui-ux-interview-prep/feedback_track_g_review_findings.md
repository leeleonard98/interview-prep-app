---
name: Track G Code Review Findings
description: AI pages review issues — useParams async, window.confirm, aria-expanded on expand/collapse, hardcoded colors, query invalidation scope, dead imports
type: feedback
---

Track G review completed 2026-04-15. Key recurring patterns to enforce:

1. **aria-expanded + aria-controls on EVERY expand/collapse** — This was fixed in Track D (QuestionCard) but regressed in Track G on CoverLetterCard and Model Answer toggle. The pattern must be applied everywhere, not just where it was previously caught.

**Why:** Same accessibility gap found and fixed in Track D review. Screen readers cannot announce toggle state without these attributes.

**How to apply:** Treat this as a checklist item before any PR: search for expand/collapse state toggles and verify aria-expanded + aria-controls are present.

2. **Never use window.confirm or window.alert** — Track D banned window.alert. Track G used window.confirm for "End Session." Both block the UI thread and cannot be styled.

**Why:** Jarring for stressed users, inconsistent with the inline two-step confirm pattern already used for deletes in the same codebase.

**How to apply:** Use inline two-step confirm (swap buttons in-place) or AlertDialog component. Never use browser native dialogs.

3. **Hardcoded colors must have dark mode variants** — `text-green-600`, `text-amber-600`, `bg-green-50` all lack dark mode counterparts. The codebase should define semantic success/warning tokens.

**Why:** Dark mode renders these colors with insufficient contrast or garish appearance.

**How to apply:** Either define CSS custom properties for success/warning colors, or at minimum always pair light colors with dark: variants (e.g., `text-green-600 dark:text-green-400`).

4. **Score badge color mapping needs semantic variants** — Badge `variant="default"` is primary color (not green), `variant="secondary"` is gray (not amber). Custom className overrides or new variants needed for green/amber/red score badges.

5. **Delete mutation invalidation should be scoped** — When deleting a resource that belongs to an application, pass `applicationId` alongside the `id` so invalidation targets the specific list query, not all lists.

6. **Remove unused imports** — Dialog was imported but never used in the application detail page. Always clean up after refactoring.

7. **useParams() is synchronous in the client** — The review originally flagged this as needing `React.use()`, but `useParams()` returns `T` directly (not a Promise). Only page/layout `params` props are async in Next.js 16. Fix was to use `useParams<{ id: string }>()` with proper generic typing instead of `as string` casts.
