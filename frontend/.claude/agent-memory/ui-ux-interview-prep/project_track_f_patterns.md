---
name: Track F Practice + Settings Patterns
description: Implementation patterns for practice mode (full-screen session with Zustand state) and settings page (profile CRUD with TanStack Query)
type: project
---

## Practice Mode (`/practice`)

- Uses `AppShell bare` for full-screen layout (no sidebar)
- Three-screen flow managed by Zustand: Setup -> Question -> Results
- Session state lives in `useUIStore.practiceSession` with `sessionComplete` flag to distinguish active vs complete
- Store holds `questionData: Record<string, Question>` alongside `questions: string[]` (IDs) to avoid re-fetching during session
- `startPracticeSession` now accepts both IDs and full Question objects
- Setup screen uses `useMutation` with `getRandomQuestions()` API (not useQuery) since it's user-triggered
- Question count selector uses toggle-button pattern (same as status filters on /applications) rather than a dropdown
- Progress bar is a thin foreground-colored div with percentage width

## Settings Page (`/settings`)

- Standard AppShell + PageHeader layout, not full-screen
- Single "Profile" section with controlled form
- Pre-populates from `useProfile()` via useEffect
- Target Companies field is a comma-separated text input that splits/joins string[]
- Inline success/error message with 3-second auto-dismiss (no toast dependency)
- Submit button disabled during mutation pending state

## API additions

- `src/lib/api/profile.ts`: GET/PUT `/api/v1/profile` with UserProfile/UpdateProfilePayload types
- `src/lib/api/questions.ts`: added `getRandomQuestions()` for `GET /api/v1/questions/random?count=N&companyName=X`
- `src/lib/hooks/useProfile.ts`: profileKeys factory, useProfile, useUpdateProfile following same pattern as useJobs

## Store changes

- `PracticeAnswer` exported from uiStore for consumption by practice page
- Added `questionData`, `sessionComplete` to PracticeSession
- Added `completePracticeSession` action

**Why:** Practice mode is a focused, distraction-free flow for users preparing for interviews. Full-screen removes sidebar to maximize focus. Zustand manages ephemeral session state that doesn't need server persistence.

**How to apply:** Any future session-based features (timed practice, mock interviews) should follow the same pattern: Zustand for session state, full-screen AppShell, three-phase flow (setup/active/results).
