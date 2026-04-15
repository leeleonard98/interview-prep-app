# Frontend Implementation Plan

**Project:** Interview Prep Microservice — Frontend  
**Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, Zustand  
**Date:** 2026-04-15

---

## Table of Contents

1. [Boilerplate Cleanup](#1-boilerplate-cleanup)
2. [Dependencies to Install](#2-dependencies-to-install)
3. [Full Project Structure](#3-full-project-structure)
4. [All Routes / Pages](#4-all-routes--pages)
5. [Key TypeScript Types](#5-key-typescript-types)
6. [API Client Layer](#6-api-client-layer)
7. [State Management Strategy](#7-state-management-strategy)
8. [Middleware Stub](#8-middleware-stub)
9. [Multi-User Readiness](#9-multi-user-readiness)

---

## 1. Boilerplate Cleanup

After running `create-next-app`, delete the following files before writing any application code. They are either unused assets or placeholder content that will be replaced entirely.

### Files to Delete

| Path | Reason |
|------|--------|
| `public/next.svg` | Default Next.js logo asset — not used |
| `public/vercel.svg` | Default Vercel logo asset — not used |
| `src/app/api/hello/route.ts` | Scaffold hello-world API route — not used |
| `src/app/page.tsx` | Scaffold landing page — replaced by the dashboard |

### Files to Modify in Place

**`src/app/globals.css`** — Strip all default CSS rules. Keep only the three Tailwind directives:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Everything below the directives in the scaffold (the `:root` block, the `body` default styles, the `@media (prefers-color-scheme: dark)` block, etc.) should be deleted. Custom CSS variables will be added later by the `shadcn init` command.

---

## 2. Dependencies to Install

Run the following commands in order. The `create-next-app` command bootstraps the project; `shadcn init` layers the component system on top; the final `npm install` adds runtime libraries.

```bash
# 1. Bootstrap the Next.js app
npx create-next-app@latest frontend \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*"

cd frontend

# 2. Initialise shadcn/ui
#    When prompted:
#      Style:          Default
#      Base color:     Slate
#      CSS variables:  Yes
npx shadcn@latest init

# 3. Add all required shadcn/ui components
npx shadcn@latest add \
  button \
  card \
  badge \
  dialog \
  input \
  textarea \
  select \
  skeleton \
  tabs \
  sheet \
  separator \
  dropdown-menu \
  tooltip

# 4. Add runtime dependencies
npm install \
  @tanstack/react-query \
  @tanstack/react-query-devtools \
  zustand \
  clsx \
  tailwind-merge \
  lucide-react
```

### Environment Variables

Create `frontend/.env.local` (never commit this file):

```bash
# Base URL of the backend API gateway / BFF
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

---

## 3. Full Project Structure

Every file listed below lives under `frontend/src/`. Leaf files that do not yet need implementation can be created as empty modules with a single `export {}` to satisfy TypeScript.

```
src/
│
├── app/                                   # Next.js App Router — all pages and layouts
│   ├── layout.tsx                         # Root layout: wraps entire app in <html>, mounts QueryProvider
│   ├── globals.css                        # Global styles: Tailwind directives + shadcn CSS variables
│   ├── page.tsx                           # / — Dashboard (overview cards, recent activity)
│   │
│   ├── applications/
│   │   ├── page.tsx                       # /applications — Paginated job application list
│   │   ├── new/
│   │   │   └── page.tsx                   # /applications/new — Form to create a new application
│   │   └── [id]/
│   │       ├── page.tsx                   # /applications/[id] — Application detail view
│   │       └── cover-letter/
│   │           └── page.tsx               # /applications/[id]/cover-letter — AI cover letter editor
│   │
│   ├── questions/
│   │   ├── page.tsx                       # /questions — Question bank, filterable by type/company
│   │   └── [companySlug]/
│   │       └── page.tsx                   # /questions/[companySlug] — Questions scoped to one company
│   │
│   ├── practice/
│   │   └── page.tsx                       # /practice — Timed mock-interview practice session
│   │
│   ├── resume/
│   │   ├── page.tsx                       # /resume — Stored base resume viewer
│   │   └── tune/
│   │       └── page.tsx                   # /resume/tune — AI-assisted resume tailoring for a specific job
│   │
│   └── settings/
│       └── page.tsx                       # /settings — User preferences (theme, API keys, etc.)
│
├── components/
│   │
│   ├── layout/
│   │   ├── AppShell.tsx                   # Outer shell: sidebar + main content area with responsive behaviour
│   │   ├── Sidebar.tsx                    # Left navigation: links, logo, collapse toggle
│   │   ├── TopBar.tsx                     # Top navigation bar: page title, breadcrumbs, user menu
│   │   └── MobileNav.tsx                  # Sheet-based nav drawer for small screens
│   │
│   ├── jobs/
│   │   ├── JobCard.tsx                    # Summary card for a single application (status badge, company, title)
│   │   ├── JobList.tsx                    # Renders a list of <JobCard> components with loading skeletons
│   │   ├── JobStatusBadge.tsx             # Coloured <Badge> for JobStatus enum values
│   │   ├── JobForm.tsx                    # Controlled form for creating/editing an application
│   │   ├── JobFilters.tsx                 # Status, date-range, and search filters bound to URL params
│   │   └── JobDetailPanel.tsx             # Full detail view used inside /applications/[id]
│   │
│   ├── questions/
│   │   ├── QuestionCard.tsx               # Renders a single question with expand/collapse for answer
│   │   ├── QuestionList.tsx               # Grid/list of <QuestionCard> components with skeletons
│   │   ├── QuestionTypeFilter.tsx         # Toggle-group filter: behavioral / technical / system_design / company_specific
│   │   └── GenerateQuestionsButton.tsx    # Triggers AI question generation for a given job/company
│   │
│   ├── prep/
│   │   ├── PracticeSession.tsx            # Orchestrates the timed practice flow (question → answer → next)
│   │   ├── PracticeQuestion.tsx           # Displays the current question and timer during practice
│   │   ├── PracticeAnswer.tsx             # Textarea for typing the user answer + submit button
│   │   └── PracticeSummary.tsx            # End-of-session summary: score, AI feedback per question
│   │
│   ├── resume/
│   │   ├── ResumeViewer.tsx               # Read-only rendered view of the stored base resume
│   │   ├── ResumeTuneForm.tsx             # Side-by-side form: job description input + AI tune controls
│   │   └── ResumeDiff.tsx                 # Shows suggested changes between base and tuned resume
│   │
│   ├── cover-letter/
│   │   ├── CoverLetterEditor.tsx          # Rich textarea for editing the AI-generated cover letter
│   │   └── CoverLetterGeneratePanel.tsx   # Sidebar panel: tone selector, regenerate button, copy button
│   │
│   └── ui/                               # Re-exported shadcn/ui primitives (auto-generated by shadcn CLI)
│       ├── button.tsx
│       ├── card.tsx
│       ├── badge.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── textarea.tsx
│       ├── select.tsx
│       ├── skeleton.tsx
│       ├── tabs.tsx
│       ├── sheet.tsx
│       ├── separator.tsx
│       ├── dropdown-menu.tsx
│       └── tooltip.tsx
│
├── lib/
│   │
│   ├── api/
│   │   ├── client.ts                      # Base fetch wrapper: getUserId(), typed ApiError, generic request<T>()
│   │   ├── jobs.ts                        # Plain async functions for all /jobs endpoints
│   │   ├── questions.ts                   # Plain async functions for all /questions endpoints
│   │   ├── resume.ts                      # Plain async functions for all /resume endpoints
│   │   └── cover-letter.ts               # Plain async functions for all /cover-letter endpoints
│   │
│   ├── hooks/
│   │   ├── useJobs.ts                     # TanStack Query hooks: useJobs(), useJob(), useCreateJob(), useUpdateJob()
│   │   ├── useQuestions.ts                # TanStack Query hooks: useQuestions(), useGenerateQuestions()
│   │   ├── useResume.ts                   # TanStack Query hooks: useResume(), useTuneResume()
│   │   └── useGenerate.ts                 # Shared mutation hook for any AI-generation endpoint
│   │
│   ├── store/
│   │   └── uiStore.ts                     # Zustand store: sidebar collapsed state, active practice session
│   │
│   ├── types/
│   │   ├── job.ts                         # JobStatus type, Job interface
│   │   ├── question.ts                    # QuestionType type, Question interface
│   │   ├── resume.ts                      # Resume, TunedResume interfaces
│   │   └── api.ts                         # ApiError, PagedResponse<T> interfaces
│   │
│   └── utils/
│       ├── cn.ts                          # Utility: merges Tailwind classes via clsx + tailwind-merge
│       └── format.ts                      # Utilities: formatDate(), formatStatus(), slugify()
│
├── providers/
│   └── QueryProvider.tsx                  # Client component that wraps children in QueryClientProvider
│
└── middleware.ts                          # Auth middleware stub (matcher configured, body is a pass-through today)
```

---

## 4. All Routes / Pages

### 4.1 `/` — Dashboard

| Property | Value |
|----------|-------|
| **File** | `src/app/page.tsx` |
| **Rendering** | Server Component (async) |
| **Purpose** | Landing page after login. Shows headline stats (total applications, active rounds, upcoming interviews) and a recent-activity feed. |
| **API calls** | `GET /jobs?pageSize=5&sort=dateApplied:desc` for recent applications; `GET /jobs/stats` for aggregate counts |
| **Key components** | `<AppShell>`, `<JobCard>` (recent list), shadcn `<Card>` (stat tiles), shadcn `<Skeleton>` (loading state) |

---

### 4.2 `/applications` — Application List

| Property | Value |
|----------|-------|
| **File** | `src/app/applications/page.tsx` |
| **Rendering** | Client Component (`"use client"`) — filters and pagination are interactive |
| **Purpose** | Full paginated list of all job applications. Supports filtering by status, date range, and free-text search. Filter state lives in URL search params. |
| **API calls** | `GET /jobs?status=&search=&page=&pageSize=` (via `useJobs()` hook) |
| **Key components** | `<AppShell>`, `<JobFilters>`, `<JobList>`, `<JobCard>`, `<JobStatusBadge>`, shadcn `<Button>` (New Application CTA) |

---

### 4.3 `/applications/new` — New Application Form

| Property | Value |
|----------|-------|
| **File** | `src/app/applications/new/page.tsx` |
| **Rendering** | Client Component (`"use client"`) |
| **Purpose** | Form to record a new job application. On submit, creates a job record and redirects to the detail page. |
| **API calls** | `POST /jobs` (via `useCreateJob()` mutation) |
| **Key components** | `<AppShell>`, `<JobForm>`, shadcn `<Input>`, `<Textarea>`, `<Select>` (status), `<Button>` |

---

### 4.4 `/applications/[id]` — Application Detail

| Property | Value |
|----------|-------|
| **File** | `src/app/applications/[id]/page.tsx` |
| **Rendering** | Server Component for initial data fetch; child interactive panels are Client Components |
| **Purpose** | Full detail view for a single application. Displays job info, status history, notes, linked questions, and quick-action buttons (edit, generate cover letter, generate questions). |
| **API calls** | `GET /jobs/:id`, `GET /questions?jobId=:id` |
| **Key components** | `<AppShell>`, `<JobDetailPanel>`, `<QuestionList>`, `<JobStatusBadge>`, `<GenerateQuestionsButton>`, shadcn `<Tabs>` (Details / Questions / Notes) |

---

### 4.5 `/applications/[id]/cover-letter` — Cover Letter Editor

| Property | Value |
|----------|-------|
| **File** | `src/app/applications/[id]/cover-letter/page.tsx` |
| **Rendering** | Client Component (`"use client"`) |
| **Purpose** | Two-pane editor for generating and refining an AI-written cover letter for the selected application. Left pane shows the editable letter; right pane shows controls (tone, length, regenerate). |
| **API calls** | `GET /jobs/:id` (context), `POST /cover-letter/generate` (via `useGenerate()` mutation), `PUT /cover-letter/:id` (save edits) |
| **Key components** | `<AppShell>`, `<CoverLetterEditor>`, `<CoverLetterGeneratePanel>`, shadcn `<Textarea>`, `<Button>`, `<Select>` (tone) |

---

### 4.6 `/questions` — Question Bank

| Property | Value |
|----------|-------|
| **File** | `src/app/questions/page.tsx` |
| **Rendering** | Client Component (`"use client"`) — filter state lives in URL params |
| **Purpose** | Browsable library of all saved interview questions across all companies. Filterable by type (behavioral, technical, system_design, company_specific) and free-text search. |
| **API calls** | `GET /questions?type=&search=&page=` (via `useQuestions()` hook) |
| **Key components** | `<AppShell>`, `<QuestionTypeFilter>`, `<QuestionList>`, `<QuestionCard>`, shadcn `<Input>` (search) |

---

### 4.7 `/questions/[companySlug]` — Company Question Bank

| Property | Value |
|----------|-------|
| **File** | `src/app/questions/[companySlug]/page.tsx` |
| **Rendering** | Server Component for initial load; expand/collapse interactions are client-side |
| **Purpose** | Subset of the question bank filtered to one company. Linked from the application detail page or sidebar company list. |
| **API calls** | `GET /questions?companySlug=:companySlug` |
| **Key components** | `<AppShell>`, `<QuestionList>`, `<QuestionCard>`, `<QuestionTypeFilter>`, `<GenerateQuestionsButton>` |

---

### 4.8 `/practice` — Practice Session

| Property | Value |
|----------|-------|
| **File** | `src/app/practice/page.tsx` |
| **Rendering** | Client Component (`"use client"`) — all session state is ephemeral UI state |
| **Purpose** | Timed mock-interview mode. Presents questions one by one, collects answers, then shows an AI-generated feedback summary at the end. Session progress is held in Zustand (not persisted). |
| **API calls** | `GET /questions` (random selection), `POST /practice/submit` (submit answers for AI feedback) |
| **Key components** | `<AppShell>`, `<PracticeSession>`, `<PracticeQuestion>`, `<PracticeAnswer>`, `<PracticeSummary>`, shadcn `<Button>`, `<Skeleton>` |

---

### 4.9 `/resume` — Base Resume

| Property | Value |
|----------|-------|
| **File** | `src/app/resume/page.tsx` |
| **Rendering** | Server Component for initial data; edit interactions are Client Components |
| **Purpose** | Stores and displays the user's base resume. Provides an upload/paste interface for first-time setup, and a read-only view with an edit and a "Tune for job" CTA. |
| **API calls** | `GET /resume` (via `useResume()` hook) |
| **Key components** | `<AppShell>`, `<ResumeViewer>`, shadcn `<Button>` (Upload, Edit, Tune), `<Skeleton>` |

---

### 4.10 `/resume/tune` — Resume Tuner

| Property | Value |
|----------|-------|
| **File** | `src/app/resume/tune/page.tsx` |
| **Rendering** | Client Component (`"use client"`) |
| **Purpose** | Paste a target job description to receive AI-suggested edits that tailor the stored base resume. Shows a diff between the base and the tuned version. |
| **API calls** | `GET /resume`, `POST /resume/tune` (via `useTuneResume()` mutation) |
| **Key components** | `<AppShell>`, `<ResumeTuneForm>`, `<ResumeDiff>`, shadcn `<Textarea>`, `<Button>`, `<Skeleton>` |

---

### 4.11 `/settings` — Settings

| Property | Value |
|----------|-------|
| **File** | `src/app/settings/page.tsx` |
| **Rendering** | Client Component (`"use client"`) |
| **Purpose** | User preferences: theme toggle, default cover-letter tone, API key display, account info placeholder for future auth integration. |
| **API calls** | `GET /settings`, `PUT /settings` |
| **Key components** | `<AppShell>`, shadcn `<Input>`, `<Select>`, `<Button>`, `<Separator>`, `<Tabs>` (General / Account) |

---

## 5. Key TypeScript Types

All types live under `src/lib/types/`. Import them with the project alias: `import type { Job } from "@/lib/types/job"`.

### `src/lib/types/job.ts`

```typescript
/**
 * Represents all possible states of a job application in the pipeline.
 */
export type JobStatus =
  | 'applied'
  | 'phone_screen'
  | 'round_1'
  | 'round_2'
  | 'round_3'
  | 'final_round'
  | 'offer'
  | 'rejected'
  | 'withdrawn'

/**
 * A single job application record as returned by the API.
 */
export interface Job {
  id: string
  userId: string
  company: string
  companyId: string
  title: string
  jobDescription: string
  jobUrl?: string
  status: JobStatus
  dateApplied: string        // ISO 8601 date string
  notes?: string
  createdAt: string          // ISO 8601 datetime string
  updatedAt: string          // ISO 8601 datetime string
}

/**
 * Payload for creating a new job application.
 * Omits server-generated fields.
 */
export type CreateJobPayload = Omit<Job, 'id' | 'userId' | 'createdAt' | 'updatedAt'>

/**
 * Payload for partially updating an existing job application.
 */
export type UpdateJobPayload = Partial<CreateJobPayload>
```

---

### `src/lib/types/question.ts`

```typescript
/**
 * Categories of interview questions.
 */
export type QuestionType =
  | 'behavioral'
  | 'technical'
  | 'system_design'
  | 'company_specific'

/**
 * A single interview question, potentially with AI-generated or user-supplied answers.
 */
export interface Question {
  id: string
  companyId: string
  jobId?: string             // If linked to a specific application
  text: string
  type: QuestionType
  suggestedAnswer?: string   // AI-generated suggested answer
  userAnswer?: string        // Answer typed by the user during practice
  aiGenerated: boolean       // true if the question itself was generated by AI
  createdAt: string          // ISO 8601 datetime string
}

/**
 * Payload for saving a user's answer to a question.
 */
export interface SaveAnswerPayload {
  questionId: string
  userAnswer: string
}
```

---

### `src/lib/types/resume.ts`

```typescript
/**
 * The user's stored base resume.
 */
export interface Resume {
  id: string
  userId: string
  content: string            // Raw text or markdown content of the resume
  updatedAt: string          // ISO 8601 datetime string
}

/**
 * Result of an AI resume-tuning operation.
 */
export interface TunedResume {
  original: string           // Original resume content (for diff display)
  tuned: string              // AI-modified resume content
  changes: ResumeChange[]    // Structured list of suggested edits
}

/**
 * A single suggested edit produced by the tuning operation.
 */
export interface ResumeChange {
  section: string            // e.g. "Work Experience", "Skills"
  type: 'add' | 'remove' | 'modify'
  before?: string
  after?: string
  rationale: string          // Why this change is suggested
}
```

---

### `src/lib/types/api.ts`

```typescript
/**
 * Standardised error shape returned by the API on non-2xx responses.
 */
export interface ApiError {
  status: number             // HTTP status code
  message: string            // Human-readable error message
  details?: Record<string, string[]>  // Field-level validation errors (optional)
}

/**
 * Wrapper for paginated list responses.
 */
export interface PagedResponse<T> {
  data: T[]
  total: number              // Total number of records matching the query
  page: number               // Current page (1-indexed)
  pageSize: number           // Number of records per page
}
```

---

## 6. API Client Layer

The API client is split into three layers: a base transport (`client.ts`), per-domain modules, and TanStack Query hooks. Pages **never** import from `lib/api/` directly — they always go through `lib/hooks/`.

### `src/lib/api/client.ts`

```typescript
import type { ApiError } from "@/lib/types/api"

/**
 * Returns the current user's ID.
 *
 * Today this returns a hardcoded string.
 * When Clerk/NextAuth is added, this function will read the session token
 * from the auth library and return the real user ID.
 */
export function getUserId(): string {
  return "default-user"
}

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"

/**
 * Generic typed fetch wrapper.
 * - Attaches Content-Type and X-User-Id headers on every request.
 * - Throws a typed ApiError on non-2xx responses.
 * - Returns parsed JSON as T on success.
 */
export async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${path}`

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    "X-User-Id": getUserId(),
    ...(options.headers ?? {}),
  }

  const response = await fetch(url, { ...options, headers })

  if (!response.ok) {
    let errorBody: Partial<ApiError> = {}
    try {
      errorBody = await response.json()
    } catch {
      // Response body was not JSON — use a generic message
    }
    const error: ApiError = {
      status: response.status,
      message: errorBody.message ?? response.statusText,
      details: errorBody.details,
    }
    throw error
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}
```

---

### `src/lib/api/jobs.ts` (representative example)

```typescript
import { request } from "@/lib/api/client"
import type { Job, CreateJobPayload, UpdateJobPayload } from "@/lib/types/job"
import type { PagedResponse } from "@/lib/types/api"

export interface ListJobsParams {
  status?: string
  search?: string
  page?: number
  pageSize?: number
  sort?: string
}

export const listJobs = (params: ListJobsParams = {}): Promise<PagedResponse<Job>> => {
  const qs = new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString()
  return request<PagedResponse<Job>>(`/jobs${qs ? `?${qs}` : ""}`)
}

export const getJob = (id: string): Promise<Job> =>
  request<Job>(`/jobs/${id}`)

export const createJob = (payload: CreateJobPayload): Promise<Job> =>
  request<Job>("/jobs", { method: "POST", body: JSON.stringify(payload) })

export const updateJob = (id: string, payload: UpdateJobPayload): Promise<Job> =>
  request<Job>(`/jobs/${id}`, { method: "PUT", body: JSON.stringify(payload) })

export const deleteJob = (id: string): Promise<void> =>
  request<void>(`/jobs/${id}`, { method: "DELETE" })
```

The same pattern — thin plain async functions delegating to `request<T>()` — is followed in:

- `src/lib/api/questions.ts` — wraps `/questions` endpoints
- `src/lib/api/resume.ts` — wraps `/resume` and `/resume/tune` endpoints
- `src/lib/api/cover-letter.ts` — wraps `/cover-letter/generate` and `/cover-letter/:id` endpoints

---

### `src/lib/hooks/useJobs.ts` (representative example)

```typescript
import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryResult,
  type UseMutationResult,
} from "@tanstack/react-query"
import { listJobs, getJob, createJob, updateJob, deleteJob, type ListJobsParams } from "@/lib/api/jobs"
import type { Job, CreateJobPayload, UpdateJobPayload } from "@/lib/types/job"
import type { PagedResponse } from "@/lib/types/api"

export const jobKeys = {
  all:    () => ["jobs"] as const,
  list:   (params: ListJobsParams) => ["jobs", "list", params] as const,
  detail: (id: string) => ["jobs", "detail", id] as const,
}

export const useJobs = (params: ListJobsParams = {}): UseQueryResult<PagedResponse<Job>> =>
  useQuery({ queryKey: jobKeys.list(params), queryFn: () => listJobs(params) })

export const useJob = (id: string): UseQueryResult<Job> =>
  useQuery({ queryKey: jobKeys.detail(id), queryFn: () => getJob(id), enabled: !!id })

export const useCreateJob = (): UseMutationResult<Job, Error, CreateJobPayload> => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: createJob,
    onSuccess: () => qc.invalidateQueries({ queryKey: jobKeys.all() }),
  })
}

export const useUpdateJob = (id: string): UseMutationResult<Job, Error, UpdateJobPayload> => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload) => updateJob(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: jobKeys.detail(id) })
      qc.invalidateQueries({ queryKey: jobKeys.all() })
    },
  })
}
```

---

### `src/providers/QueryProvider.tsx`

```typescript
"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { useState, type ReactNode } from "react"

export function QueryProvider({ children }: { children: ReactNode }) {
  // One QueryClient per browser session; stable across re-renders
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,        // Data is fresh for 1 minute
            retry: 1,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={client}>
      {children}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  )
}
```

Mount `<QueryProvider>` in `src/app/layout.tsx` so it wraps the entire application.

---

## 7. State Management Strategy

State is divided into three tiers based on its origin and lifetime. Using the wrong tier for a given piece of state is a common source of bugs and unnecessary complexity — follow this mapping strictly.

### Tier 1: TanStack Query — Server State

**Use for:** Any data that originates from the API. This includes job applications, questions, resume content, and AI-generated text.

**Rules:**
- All reads go through `useQuery`. Never `fetch` directly in a component.
- All writes go through `useMutation` with `onSuccess` cache invalidation.
- Use `queryKey` factories (e.g. `jobKeys.list(params)`) so invalidation is precise.
- Do not duplicate server data in Zustand or component state.

**Lives in:** `src/lib/hooks/*.ts`

| Data | Hook | Query key shape |
|------|------|-----------------|
| Application list | `useJobs(params)` | `["jobs", "list", params]` |
| Single application | `useJob(id)` | `["jobs", "detail", id]` |
| Question list | `useQuestions(params)` | `["questions", "list", params]` |
| Base resume | `useResume()` | `["resume"]` |
| Tuned resume result | `useTuneResume()` | N/A — mutation only |

---

### Tier 2: URL Search Params — Filter / Sort / Pagination State

**Use for:** Any state that should survive a page refresh, be shareable via URL, or be controlled by the browser back button. This includes search queries, active filters, sort order, and current page number.

**Rules:**
- Read with `useSearchParams()` (Next.js App Router).
- Write with `router.push()` or `router.replace()` — use `replace` when the change should not add a history entry (e.g., typing in a search box).
- Keep filter components uncontrolled with respect to React state — they derive their current value from the URL.

**Lives in:** `src/app/**/page.tsx` and filter components like `<JobFilters>`, `<QuestionTypeFilter>`

| Parameter | Page | Type |
|-----------|------|------|
| `?status=` | `/applications` | `JobStatus` |
| `?search=` | `/applications`, `/questions` | `string` |
| `?page=` | `/applications`, `/questions` | `number` |
| `?type=` | `/questions` | `QuestionType` |
| `?sort=` | `/applications` | `string` |

---

### Tier 3: Zustand — Ephemeral UI State

**Use for:** Transient UI state that is local to the client session, should not be in the URL, and does not come from the server. Examples: whether the sidebar is collapsed, the current state of an in-progress practice session.

**Rules:**
- Do **not** put server data in Zustand.
- Do **not** put filter/pagination state in Zustand (it belongs in Tier 2).
- Reset practice session state when the user navigates away from `/practice`.

**Lives in:** `src/lib/store/uiStore.ts`

```typescript
import { create } from "zustand"

interface PracticeSession {
  questionIds: string[]
  currentIndex: number
  answers: Record<string, string>  // questionId → user answer
  isComplete: boolean
}

interface UIStore {
  // Sidebar
  sidebarCollapsed: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebar: () => void

  // Practice session
  practiceSession: PracticeSession | null
  startPracticeSession: (questionIds: string[]) => void
  submitPracticeAnswer: (questionId: string, answer: string) => void
  advancePracticeSession: () => void
  endPracticeSession: () => void
}

export const useUIStore = create<UIStore>((set) => ({
  sidebarCollapsed: false,
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  practiceSession: null,
  startPracticeSession: (questionIds) =>
    set({ practiceSession: { questionIds, currentIndex: 0, answers: {}, isComplete: false } }),
  submitPracticeAnswer: (questionId, answer) =>
    set((s) => ({
      practiceSession: s.practiceSession
        ? { ...s.practiceSession, answers: { ...s.practiceSession.answers, [questionId]: answer } }
        : null,
    })),
  advancePracticeSession: () =>
    set((s) => {
      if (!s.practiceSession) return s
      const nextIndex = s.practiceSession.currentIndex + 1
      const isComplete = nextIndex >= s.practiceSession.questionIds.length
      return { practiceSession: { ...s.practiceSession, currentIndex: nextIndex, isComplete } }
    }),
  endPracticeSession: () => set({ practiceSession: null }),
}))
```

---

## 8. Middleware Stub

`src/middleware.ts` is the single place where auth enforcement will be added. Today it passes all requests through without modification. The `matcher` config is already set so that when auth logic is added to the function body, it applies to every app route while correctly excluding static assets and Next.js internals.

```typescript
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Auth middleware.
 *
 * TODAY: passes all requests through unconditionally.
 *
 * WHEN CLERK IS ADDED:
 *   1. Wrap this file with `clerkMiddleware()` from `@clerk/nextjs/server`.
 *   2. Use `auth().protect()` for routes that require authentication.
 *   3. Read `auth().userId` and inject it into request headers so API
 *      proxy routes can forward it to the backend as `X-User-Id`.
 *
 * WHEN NEXT-AUTH IS ADDED:
 *   1. Import `withAuth` from `next-auth/middleware`.
 *   2. Export `default withAuth(middleware, { callbacks: { ... } })`.
 *   3. Read `token.sub` and inject it as `X-User-Id`.
 */
export function middleware(request: NextRequest) {
  // Pass-through: no auth checks yet.
  // The X-User-Id header is injected by the API client on the browser side
  // (see lib/api/client.ts → getUserId()) until real auth is wired up.
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     *   - _next/static  (static files)
     *   - _next/image   (image optimisation)
     *   - favicon.ico
     *   - public folder assets (svg, png, jpg, ico, webp)
     *
     * This ensures the middleware runs on every application route and
     * API proxy route without interfering with Next.js internals.
     */
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

---

## 9. Multi-User Readiness

The application is architected to support multiple users from day one, even though auth has not been integrated yet. The design ensures that plugging in Clerk or NextAuth later is a contained, low-risk change.

### How it works today

`getUserId()` in `src/lib/api/client.ts` returns the hardcoded string `"default-user"`. Every request made by `request<T>()` attaches this value as the `X-User-Id` header. The backend reads this header to scope all data queries to the correct user. This means the backend is already multi-user capable — only the frontend ID source needs to change.

```
Browser                  Next.js (API proxy route)         Backend API
  |                               |                              |
  |── POST /api/jobs ────────────>|                              |
  |   (no X-User-Id yet)         |── POST /jobs ──────────────>|
  |                               |   X-User-Id: default-user   |
  |                               |<── 201 Created ─────────────|
  |<── 201 Created ───────────────|                              |
```

> Note: If API calls are made directly from the browser to the backend (no Next.js proxy), then the `X-User-Id` header is attached by `client.ts` in the browser. If Next.js API proxy routes are used as a BFF, those routes must forward the header — they should read the user identity from the session and set `X-User-Id` themselves, never trusting a client-supplied value.

### Migration path when adding Clerk

1. `npm install @clerk/nextjs`
2. Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to `.env.local`.
3. Replace the `middleware.ts` body with `clerkMiddleware()`.
4. Update `getUserId()` in `client.ts`:

```typescript
// Before (stub):
export function getUserId(): string {
  return "default-user"
}

// After (Clerk):
import { auth } from "@clerk/nextjs/server"

export function getUserId(): string {
  const { userId } = auth()
  if (!userId) throw new Error("Not authenticated")
  return userId
}
```

5. Wrap `src/app/layout.tsx` with `<ClerkProvider>`.

No other files need to change. Because `getUserId()` is called inside `request<T>()`, every API call across the entire application automatically picks up the real user ID.

### Migration path when adding NextAuth

1. `npm install next-auth`
2. Create `src/app/api/auth/[...nextauth]/route.ts` with the provider config.
3. Replace the `middleware.ts` body with `withAuth(...)`.
4. Update `getUserId()` in `client.ts`:

```typescript
// After (NextAuth — client-side usage):
import { getSession } from "next-auth/react"

export async function getUserId(): Promise<string> {
  const session = await getSession()
  if (!session?.user?.id) throw new Error("Not authenticated")
  return session.user.id
}
```

> If `getUserId()` becomes async, `request<T>()` must also be updated to `await getUserId()`.

### Summary table

| Concern | Today | After auth |
|---------|-------|------------|
| User identity source | Hardcoded `"default-user"` in `getUserId()` | Auth library session (Clerk / NextAuth) |
| Header injection | `client.ts` attaches `X-User-Id` on every request | Same — `client.ts` reads real user ID |
| Route protection | `middleware.ts` is a pass-through | `middleware.ts` body enforces auth |
| Files changed | None | `client.ts` (4 lines), `middleware.ts` (body only), `layout.tsx` (provider wrapper) |
| Data isolation | Backend scopes queries to `X-User-Id` | Same — backend unchanged |
