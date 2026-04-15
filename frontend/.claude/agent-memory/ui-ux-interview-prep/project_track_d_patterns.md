---
name: Track D Component Patterns
description: Approved UI patterns for job/question components and page layouts in Track D implementation
type: project
---

## Component patterns established in Track D

**Job components** (`src/components/jobs/`):
- JobStatusBadge: thin wrapper over Badge + STATUS_COLORS/STATUS_LABELS from format.ts
- JobCard: Link-wrapped Card with company, role, badge, date, truncated notes
- JobList: grid layout with 3 states (loading skeletons, empty with CTA, data grid)
- JobForm: controlled form with inline validation, collapsible JD field, uses useCreateJob/useUpdateJob

**Question components** (`src/components/questions/`):
- QuestionCard: expandable answer section via local state toggle, difficulty/type/source badges
- QuestionList: same 3-state pattern as JobList
- QuestionForm: controlled form with company prop, resets on success

**Page patterns**:
- All pages use `"use client"` with TanStack Query hooks for data
- AppShell wraps every page; PageHeader provides consistent title/actions bar
- Filter buttons use foreground/background toggle (not shadcn Tabs) for status/type filtering
- Auto-save on notes tab uses 2s debounce with useEffect cleanup
- Empty states are instructional with a single clear CTA
- base-ui Select uses `value` + `onValueChange` (not Radix onChange)
- Button composition uses `render={<Link href="..." />}` per shadcn v4/base-ui pattern

**Why:** These patterns were validated against the existing Track B foundation (types, hooks, API client, layout shell). They follow the minimalist principle of progressive disclosure and single-primary-action screens.

**How to apply:** Future tracks (AI features, practice mode, resume) should follow the same component-level patterns: 3-state lists, controlled forms with inline validation, PageHeader for actions, filter buttons for client-side filtering.
