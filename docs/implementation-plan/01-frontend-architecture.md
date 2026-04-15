
# Frontend Architecture

## Stack
- **Framework:** Next.js 14+ (App Router, TypeScript)
- **Styling:** Tailwind CSS + shadcn/ui (Default style, Slate base color)
- **Server state:** TanStack Query (React Query)
- **Client state:** Zustand (UI-only: practice session, sidebar collapse)
- **Icons:** lucide-react

## Initial Setup Commands

```bash
npx create-next-app@latest frontend \
  --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"

cd frontend
npx shadcn@latest init

# shadcn components to install upfront
npx shadcn@latest add button card badge dialog input textarea select
npx shadcn@latest add skeleton tabs sheet separator dropdown-menu tooltip

npm install @tanstack/react-query @tanstack/react-query-devtools
npm install zustand
npm install clsx tailwind-merge
```

## Boilerplate to DELETE After Scaffolding

| File/Path | Action |
|---|---|
| `public/next.svg` | Delete |
| `public/vercel.svg` | Delete |
| `src/app/api/hello/` | Delete entire folder |
| `src/app/page.tsx` | Replace entirely (becomes Dashboard) |
| `src/app/globals.css` | Keep file, gut content — leave only Tailwind directives |

## Project Structure

```
src/
├── app/
│   ├── layout.tsx                        # Root layout: AppShell, providers, fonts
│   ├── page.tsx                          # Dashboard
│   ├── applications/
│   │   ├── page.tsx                      # Application tracker list
│   │   ├── new/
│   │   │   └── page.tsx                  # Add new application form
│   │   └── [id]/
│   │       ├── page.tsx                  # Application detail (tabs)
│   │       └── cover-letter/
│   │           └── page.tsx              # Cover letter generator
│   ├── questions/
│   │   ├── page.tsx                      # Company question bank home
│   │   └── [companySlug]/
│   │       └── page.tsx                  # Company-specific questions
│   ├── practice/
│   │   └── page.tsx                      # Full-screen practice mode
│   ├── resume/
│   │   ├── page.tsx                      # Resume hub
│   │   └── tune/
│   │       └── page.tsx                  # Resume tuner (upload → diff)
│   ├── settings/
│   │   └── page.tsx                      # User profile settings
│   └── api/
│       └── generate/
│           └── route.ts                  # Thin proxy to Java backend AI endpoints
│
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx                  # Sidebar + content wrapper
│   │   ├── Sidebar.tsx                   # Navigation sidebar
│   │   └── PageHeader.tsx                # Page title + breadcrumb
│   ├── applications/
│   │   ├── ApplicationCard.tsx
│   │   ├── ApplicationList.tsx
│   │   ├── ApplicationForm.tsx           # Shared create/edit form
│   │   ├── StatusBadge.tsx               # Color-coded status pill
│   │   └── StatusTimeline.tsx            # Visual round progression
│   ├── questions/
│   │   ├── QuestionCard.tsx
│   │   ├── QuestionList.tsx
│   │   ├── QuestionForm.tsx
│   │   └── PracticeMode.tsx              # Full-screen Q&A session
│   ├── cover-letter/
│   │   ├── CoverLetterForm.tsx           # Inputs panel
│   │   └── CoverLetterEditor.tsx         # TipTap streaming editor
│   ├── resume/
│   │   ├── ResumeUploader.tsx
│   │   ├── ResumeDiffView.tsx            # Side-by-side original/tuned
│   │   └── ResumeVersionList.tsx
│   └── ui/                               # shadcn output — do not add custom components here
│
├── lib/
│   ├── api/
│   │   ├── client.ts                     # Base fetch client (reads NEXT_PUBLIC_API_BASE_URL)
│   │   ├── applications.ts
│   │   ├── questions.ts
│   │   ├── resume.ts
│   │   └── cover-letter.ts
│   ├── hooks/
│   │   ├── useApplications.ts            # TanStack Query hooks
│   │   ├── useQuestions.ts
│   │   ├── useResume.ts
│   │   ├── useCoverLetter.ts
│   │   └── useClaudeStream.ts            # SSE stream consumer for cover letter
│   ├── store/
│   │   └── uiStore.ts                    # Zustand: practice session, sidebar state
│   ├── types/
│   │   ├── application.ts
│   │   ├── question.ts
│   │   ├── resume.ts
│   │   └── api.ts                        # ApiResponse<T>, ApiError, PagedResponse<T>
│   └── utils/
│       ├── cn.ts                         # clsx + tailwind-merge helper
│       └── format.ts                     # date formatters, status label maps
│
├── providers/
│   └── QueryProvider.tsx                 # TanStack QueryClientProvider wrapper
│
└── middleware.ts                         # Auth stub — route matchers ready, logic empty
```

## Page Breakdown

### `/` — Dashboard
- **Rendering:** Server Component + client islands
- **Data:** `GET /api/v1/applications?limit=5&sort=updatedAt`, counts by status
- **Components:** `ApplicationCard`, `StatusBadge`, `PageHeader`
- **Empty state:** Centered "Add Your First Application" card, 3 greyed-out feature cards below

### `/applications` — Tracker List
- **Rendering:** Server Component for initial list
- **Data:** `GET /api/v1/applications` (supports `?status=` and `?sort=` query params)
- **State:** Filter/sort in URL search params (bookmarkable)
- **Components:** `ApplicationList`, `ApplicationCard`, `StatusBadge`

### `/applications/new` — Add Application
- **Rendering:** Client Component
- **Data:** `POST /api/v1/applications` on submit
- **Form fields:** Company, role, status, date applied, notes, job description (expandable)
- **Components:** `ApplicationForm`

### `/applications/[id]` — Application Detail
- **Rendering:** Server Component
- **Data:** `GET /api/v1/applications/:id`, `GET /api/v1/questions?company=`
- **Tabs:** Overview | Rounds | Cover Letters | Question Bank (link)
- **Components:** `StatusTimeline`, `StatusBadge`, `QuestionList`

### `/applications/[id]/cover-letter` — Cover Letter Generator
- **Rendering:** Client Component
- **Data:** Pre-filled from application record; streams from `POST /api/generate/cover-letter`
- **Layout:** Two-panel (40% inputs, 60% streaming editor)
- **Components:** `CoverLetterForm`, `CoverLetterEditor`

### `/questions` — Question Bank Home
- **Rendering:** Server Component
- **Data:** `GET /api/v1/questions/companies` (company names + counts)
- **Components:** Company cards grid, search bar

### `/questions/[companySlug]` — Company Questions
- **Rendering:** Client Component (highly interactive)
- **Data:** `GET /api/v1/questions?company=`, `POST /api/v1/questions/generate`
- **Tabs:** All | Behavioral | Technical | System Design
- **AI panel:** Side panel for generating suggestions (does not navigate away)
- **Components:** `QuestionList`, `QuestionCard`, `QuestionForm`

### `/practice` — Practice Mode
- **Rendering:** Client Component, full-screen (hides sidebar)
- **Data:** `GET /api/v1/questions/practice`, `POST /api/v1/questions/:id/grade`
- **Flow:** Setup → Question → Answer → Feedback → Next (5 questions → Session Summary)
- **State (Zustand):** current question index, session answers, session score

### `/resume` — Resume Hub
- **Rendering:** Server Component
- **Data:** `GET /api/v1/resumes`
- **Components:** `ResumeVersionList`, upload CTA

### `/resume/tune` — Resume Tuner
- **Rendering:** Client Component
- **Data:** `POST /api/v1/resumes/upload`, `POST /api/v1/resumes/:id/tune`
- **Flow:** Upload → Job selection → Progress SSE → Diff view (same page, animated transition)
- **Components:** `ResumeUploader`, `ResumeDiffView`

### `/settings` — User Profile
- **Rendering:** Client Component
- **Data:** `GET /api/v1/settings/profile`, `PUT /api/v1/settings/profile`
- **Fields:** Name, current role, top skills (tags input), career summary (textarea)
- **Purpose:** Fields used as context in cover letter + resume AI prompts

## State Management — Three Tiers

| Tier | Tool | What lives here |
|---|---|---|
| Server state | TanStack Query | All backend data — jobs, questions, resumes, cover letters |
| URL state | `useSearchParams` + `useRouter` | Filters, sort order, active tabs, pagination |
| Ephemeral UI | Zustand | Practice session state, sidebar collapsed, multi-step wizard position |

**Rule:** If it can go in URL params or TanStack Query, it must. Zustand is the last resort.

## API Integration Layer

`lib/api/client.ts` is the single place where:
- `NEXT_PUBLIC_API_BASE_URL` is read
- `Content-Type: application/json` is set
- Auth token is attached (stubbed: no-op today, reads from cookie later)
- Non-2xx responses are thrown as typed `ApiError`
- A generic `request<T>(path, options): Promise<T>` is exported

Domain modules (`applications.ts`, `questions.ts`, etc.) call `request<T>` — never raw `fetch`.

Hooks (`useApplications.ts`, etc.) wrap domain modules in `useQuery` / `useMutation`.

Pages import hooks only — never raw API functions.

## Environment Variables

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
# No Claude key here — all AI calls go through the Java backend
```

## Claude API: Routing Through the Backend

All Claude calls flow: `Browser → Next.js /api/generate/* (thin proxy) → Java backend → Anthropic`

The Next.js API route (`app/api/generate/route.ts`) exists only to:
1. Keep the Java backend URL out of the browser
2. Inject the `X-User-Id` header (today: `"default-user"`)
3. Forward the request body verbatim and stream the response back

**Never put `ANTHROPIC_API_KEY` in a `NEXT_PUBLIC_` env var.**

## Multi-User Extensibility

`lib/api/client.ts` exports a `getUserId()` function that returns `"default-user"` today.
When Clerk/NextAuth is added: replace this one function body. No other code changes.

`src/middleware.ts` created immediately with this shape:

```typescript
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // STUB: single-user mode — always allow through.
  // To add auth: validate JWT here, redirect to /login if invalid.
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/applications/:path*',
    '/questions/:path*',
    '/practice/:path*',
    '/resume/:path*',
    '/settings/:path*',
  ],
}
```

## Key Types

```typescript
// lib/types/application.ts
export type ApplicationStatus =
  | 'APPLIED' | 'PHONE_SCREEN' | 'ROUND_1' | 'ROUND_2'
  | 'ROUND_3' | 'FINAL_ROUND' | 'OFFER' | 'REJECTED' | 'WITHDRAWN'

export interface Application {
  id: string
  userId: string
  company: string
  role: string
  status: ApplicationStatus
  roundsReached: number | null
  dateApplied: string        // ISO date
  notes?: string
  jobDescription?: string
  createdAt: string
  updatedAt: string
}

// lib/types/question.ts
export type QuestionType = 'BEHAVIORAL' | 'TECHNICAL' | 'SYSTEM_DESIGN' | 'DOMAIN'
export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD'
export type QuestionSource = 'USER_SUBMITTED' | 'AI_GENERATED'

export interface Question {
  id: string
  company: string
  applicationId?: string
  questionText: string
  answerText?: string
  type: QuestionType
  difficulty: QuestionDifficulty
  source: QuestionSource
  isPublic: boolean
  createdAt: string
}

// lib/types/api.ts
export interface ApiError {
  status: number
  message: string
  code: string
}

export interface PagedResponse<T> {
  data: T[]
  meta: { total: number; page: number; pageSize: number }
}

export interface ApiResponse<T> {
  data: T
  meta: { timestamp: string }
  error: null | { code: string; message: string }
}
```

## Rendering Strategy

| Route | Strategy | Reason |
|---|---|---|
| `/` | Server Component + client islands | Counts SSR'd, mutations client-side |
| `/applications` | Server Component | Initial list SSR'd |
| `/applications/[id]` | Server Component | Static enough at request time |
| `/applications/[id]/cover-letter` | Client Component | SSE streaming, editor interaction |
| `/questions/[companySlug]` | Client Component | AI panel, tabs, live form |
| `/practice` | Client Component | Full session state |
| `/resume/tune` | Client Component | File upload, SSE progress |
| `/settings` | Client Component | Form mutations |
