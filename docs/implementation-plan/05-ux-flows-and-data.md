# 05 — UX Flows, Data Flow, and Multi-User Plan

**Document scope:** Navigation structure, empty states, detailed step-by-step user flows for every major feature, data-fetching strategy, optimistic update policy, key data model decisions, mobile behaviour, and the delta required to move from the single-user MVP to a full multi-user system.

---

## Table of Contents

1. [Navigation Structure](#1-navigation-structure)
2. [Empty State / First Visit](#2-empty-state--first-visit)
3. [User Flows](#3-user-flows)
   - [3a. Adding a Job Application](#3a-adding-a-job-application)
   - [3b. Adding Questions to a Company](#3b-adding-questions-to-a-company)
   - [3c. Practice Mode](#3c-practice-mode)
   - [3d. Cover Letter Generation](#3d-cover-letter-generation)
   - [3e. Resume Tuning](#3e-resume-tuning)
4. [Data Fetching Strategy](#4-data-fetching-strategy)
5. [Optimistic vs Wait-for-Server Updates](#5-optimistic-vs-wait-for-server-updates)
6. [Question Bank Data Model Decision](#6-question-bank-data-model-decision)
7. [Cover Letter Version History](#7-cover-letter-version-history)
8. [Resume Version History](#8-resume-version-history)
9. [Mobile Considerations](#9-mobile-considerations)
10. [Multi-User Phase Changes](#10-multi-user-phase-changes)

---

## 1. Navigation Structure

### Pattern

The app uses a **persistent left sidebar** combined with a **top context bar**. The sidebar provides global navigation. The context bar appears only when the user has drilled into a specific entity (e.g., a job application) and provides entity-level tab navigation without a full page reload.

### Sidebar Links

| Label | Route | Icon |
|---|---|---|
| Dashboard | `/` | grid |
| Applications | `/applications` | briefcase |
| Question Bank | `/questions` | help-circle |
| Practice | `/practice` | play-circle |
| Resume | `/resume` | file-text |
| *(divider)* | | |
| Settings | `/settings` | settings |

The sidebar is **collapsible**: a toggle button at the bottom-left collapses it to icon-only mode (56 px wide), expanding content area. On screens narrower than 768 px the sidebar is replaced entirely by a **bottom tab bar** (see Section 9).

### Top Context Bar

The context bar renders below the primary top navigation strip when the user is inside an application record. It displays a breadcrumb and a set of entity-level tabs.

**Example:**

```
Applications > Google — SWE L4   |   Overview   Rounds   Cover Letters   Question Bank
```

Clicking a tab uses client-side routing (hash or search-param based) and does not trigger a full navigation. The breadcrumb segment "Google — SWE L4" is a link back to `/applications/{id}`.

The context bar is absent on top-level routes (`/`, `/questions`, `/practice`, `/resume`, `/settings`).

---

### ASCII Wireframe — App Shell Layout

```
+------------------------------------------------------------------+
|  [=] Interview Prep                              [user avatar]   |  <- top strip (32px)
+----------+-------------------------------------------------------+
|          |  Applications > Google — SWE L4                       |  <- context bar
|  [#] Dash|  [ Overview ] [ Rounds ] [ Cover Letters ] [ Q Bank ] |    (only when in entity)
|          +-------------------------------------------------------+
|  [B] Apps|                                                       |
|          |                                                       |
|  [?] Q   |                                                       |
|  Bank    |              MAIN CONTENT AREA                        |
|          |                                                       |
|  [>] Prac|                                                       |
|          |                                                       |
|  [F] Res |                                                       |
|          |                                                       |
|  -----   |                                                       |
|  [S] Set |                                                       |
|          |                                                       |
|  [<]     |                                                       |  <- collapse toggle
+----------+-------------------------------------------------------+

Collapsed sidebar (icon-only, 56px):
+----+-------------------------------------------------------+
| #  |                                                       |
| B  |              MAIN CONTENT AREA                        |
| ?  |                                                       |
| >  |                                                       |
| F  |                                                       |
| -- |                                                       |
| S  |                                                       |
| >  |                                                       |
+----+-------------------------------------------------------+
```

---

## 2. Empty State / First Visit

When no data exists (fresh account or single-user MVP first run), the dashboard renders a guided empty state rather than blank space.

### Layout

```
+--------------------------------------------------------------+
|  QUICK START BANNER                                    [x]   |
|  "Paste a job description to get started in 30 seconds"      |
|  [ Get Started ]                                             |
+--------------------------------------------------------------+

        +----------------------------------+
        |                                  |
        |   + Add Your First Application   |  <- inline card, centered
        |                                  |
        +----------------------------------+

  +----------------+  +----------------+  +----------------+
  |  [greyed out]  |  |  [greyed out]  |  |  [greyed out]  |
  | Generate       |  | Write Cover    |  | Tune Resume    |
  | Questions      |  | Letter         |  |                |
  |                |  |                |  |                |
  | Add a job      |  | Add a job      |  | Add a job      |
  | application    |  | application    |  | application    |
  | first          |  | first          |  | first          |
  +----------------+  +----------------+  +----------------+
```

### Behaviour Rules

1. **"Add Your First Application" card** — clicking anywhere on it opens the inline application form in place (no modal, no navigation). The card expands vertically to reveal the form fields.

2. **Greyed-out feature cards** — rendered at 40% opacity with a `cursor: not-allowed` overlay. They are not interactive until at least one application exists. Once an application is added they become active and the overlay is removed.

3. **Quick Start banner** — dismissible via the `[x]` button. Dismissal state stored in `localStorage` so it does not reappear on refresh. The banner does not re-appear after first dismissal even if the user later deletes all applications.

4. **After first application added** — the centered card is replaced by the standard applications table/list. The greyed-out cards become fully interactive.

---

## 3. User Flows

### 3a. Adding a Job Application

**Entry points:**
- "Add Your First Application" card (empty state)
- "+ New Application" button in the Applications page header
- Quick Start banner CTA

**Decision: single-page inline form, not a wizard.** All fields are visible immediately. There is no "Next" step. This reduces cognitive load for frequent repeat use (users often track applications quickly).

#### Step-by-Step Flow

```
Step 1: User clicks "+ New Application"
        └─ Form expands inline at top of applications list
           (or inside the empty-state card)

Step 2: Initial visible fields render:
        ┌─────────────────────────────────────────┐
        │ Company Name  [_____________________]   │
        │ Role Title    [_____________________]   │
        │ Status        [Dropdown: Wishlist ▾]    │
        │ Date Applied  [Date picker: today]      │
        └─────────────────────────────────────────┘

Step 3: User fills in Company Name
        └─ "Add Job Description" expandable section
           appears below the four fields:

        ┌─────────────────────────────────────────┐
        │ [v] Add Job Description (optional)      │
        │     ┌───────────────────────────────┐   │
        │     │ Paste JD here...              │   │
        │     │                               │   │
        │     └───────────────────────────────┘   │
        └─────────────────────────────────────────┘

Step 4: User optionally expands "Interview Rounds":
        ┌─────────────────────────────────────────┐
        │ [>] Interview Rounds (0)                │
        │     (collapsed by default — most users  │
        │      fill this in retrospectively)      │
        └─────────────────────────────────────────┘
        When expanded:
        ┌─────────────────────────────────────────┐
        │ Round 1  Type [Recruiter Screen ▾]      │
        │          Date [____________]            │
        │          Notes [___________________]   │
        │ [+ Add Round]                           │
        └─────────────────────────────────────────┘

Step 5: User clicks "Save Application"
        └─ OPTIMISTIC UPDATE:
           - Form collapses immediately
           - New row appears at top of applications list
             with a subtle "Saving..." pulse on the status badge
           - POST /api/applications fires in background
           - On success: pulse stops, row is stable
           - On failure: row is removed, toast error shown,
             form re-opens with filled values preserved
```

**Status dropdown values:** Wishlist, Applied, Phone Screen, Technical, Onsite, Offer, Rejected, Withdrawn.

**Validation:** Company Name and Role Title are required. All other fields optional. Client-side validation only on submit — no per-field inline errors to avoid friction.

---

### 3b. Adding Questions to a Company

**Entry points:**
- Application detail page → "View Question Bank for [Company]" button (in Overview tab or Question Bank tab)
- Global `/questions` page → company card → "Open Bank"

#### Step-by-Step Flow

```
Step 1: User arrives at Company Question Bank page
        URL: /questions/[companyId]

        ┌─────────────────────────────────────────────────────┐
        │  Google — Question Bank                             │
        │  [All (24)] [Behavioral (10)] [Technical (9)]       │
        │  [System Design (5)]                                │
        ├─────────────────────────────────────────────────────┤
        │  [+ Add Question Manually]  [✨ Get AI Suggestions] │
        ├─────────────────────────────────────────────────────┤
        │  Q: Tell me about a time you dealt with ambiguity   │
        │  Tags: [Behavioral] [AI] [Verified]     [Practice]  │
        │  ──────────────────────────────────────────────────  │
        │  Q: Design a URL shortener                         │
        │  Tags: [System Design] [AI]              [Practice] │
        └─────────────────────────────────────────────────────┘

Step 2a: "Add Question Manually" clicked
         └─ Inline form expands below the action buttons:

         ┌─────────────────────────────────────────────────┐
         │ Question text  [_____________________________]  │
         │ Category       [Behavioral ▾]                   │
         │ Difficulty     [Medium ▾]                       │
         │ Source         [My Interview ▾]                 │
         │ [Save Question]  [Cancel]                       │
         └─────────────────────────────────────────────────┘

         └─ On Save: OPTIMISTIC — question appears at top
            of the list with "Verified" badge (source = My Interview)
            before server confirms.

Step 2b: "Get AI Suggestions" clicked
         └─ Side panel slides in from the right (not a new page):

         ┌──────────────────────────────────────┐
         │  ✨ AI Question Suggestions     [×]  │
         │  Role / Stage filters:               │
         │  Role      [SWE L4 (pre-filled) ▾]  │
         │  Stage      [All Stages ▾]           │
         │  Category   [All ▾]                  │
         │  Count      [10 ▾]                   │
         │  [Generate Questions]                 │
         └──────────────────────────────────────┘

Step 3 (AI flow): User clicks "Generate Questions"
        └─ Side panel body replaces filters with 10 skeleton cards:

        ┌──────────────────────────────────────┐
        │  [████████████████████████]          │
        │  [█████████]    [Add] [Dismiss]      │
        │  ────────────────────────────────    │
        │  [████████████████████████]          │
        │  [█████████]    [Add] [Dismiss]      │
        │  ...                                 │
        └──────────────────────────────────────┘

Step 4: Batch arrives (single API response, not streaming):
        - Skeleton cards fill in with real question text
        - Each card has "Add to Bank" and "Dismiss" buttons
        - "Add to Bank" → question moves to main list with [AI] badge
        - "Dismiss" → card slides out with fade
        - Side panel stays open until user closes [×]

Step 5: Tag semantics
        - [AI]       — question was generated by Claude
        - [Verified] — source = "My Interview" (user was actually asked this)
        - Both can coexist if user marks an AI-generated Q as verified
```

**Tab filtering:** Tabs filter the question list client-side (no server roundtrip). Count in each tab label updates in real time as questions are added/dismissed.

---

### 3c. Practice Mode

**Entry points:**
- Application detail page → "Practice" button (pre-selects company)
- Global `/practice` route (user selects company manually)
- Company Question Bank page → "Practice All" or "Practice [Category]"

Practice mode is **full-screen**: the left sidebar and top context bar are hidden via a `layout="bare"` flag on the route. The user can exit via an "Exit Practice" button (top-left corner).

#### ASCII Wireframe — Practice Screen

```
+------------------------------------------------------------------+
|  [Exit Practice]          Google — SWE L4            Q 3 of 10  |
+------------------------------------------------------------------+
|                                                                  |
|   Category: Behavioral                        [00:02:14]  [stop] |
|                                                                  |
|   Tell me about a time you had to influence a team              |
|   without direct authority.                                      |
|                                                                  |
|   ┌────────────────────────────────────────────────────────┐    |
|   │                                                        │    |
|   │  Type your answer here...                              │    |
|   │                                                        │    |
|   │                                                        │    |
|   │                                                        │    |
|   └────────────────────────────────────────────────────────┘    |
|   0 / 600 words                                                  |
|                                                                  |
|   [ Submit for Feedback ]                    [ Skip → ]         |
|                                                                  |
+------------------------------------------------------------------+

FEEDBACK STATE (replaces answer textarea):
+------------------------------------------------------------------+
|  [Exit Practice]          Google — SWE L4            Q 3 of 10  |
+------------------------------------------------------------------+
|   Tell me about a time you had to influence a team...            |
|                                                                  |
|   ┌──────────────────────────────────────────────────────────┐   |
|   │  Score   [=========>         ] 7 / 10                   │   |
|   │                                                          │   |
|   │  Strengths                                               │   |
|   │  • Clear situation setup using STAR method               │   |
|   │  • Specific metric cited (increased adoption 40%)        │   |
|   │                                                          │   |
|   │  Improvements                                            │   |
|   │  • Missing reflection on what you would do differently   │   |
|   │  • Action section was brief — expand on your strategy    │   |
|   │                                                          │   |
|   │  [ Reveal Model Answer ▾ ]  (hidden by default)         │   |
|   └──────────────────────────────────────────────────────────┘   |
|                                                                  |
|   [ ← Back to Question ]              [ Next Question → ]       |
|                                                                  |
+------------------------------------------------------------------+

SESSION SUMMARY (after 5 questions):
+------------------------------------------------------------------+
|                    Session Complete                              |
|                                                                  |
|   Average Score        7.4 / 10                                 |
|   Strongest Category   System Design                            |
|   Weakest Category     Behavioral                               |
|   Total Time           14m 32s                                  |
|                                                                  |
|   Q1  Design a rate limiter           8/10  System Design       |
|   Q2  Tell me about ambiguity...      6/10  Behavioral          |
|   Q3  Influence without authority     7/10  Behavioral          |
|   Q4  Consistent hashing             9/10  System Design        |
|   Q5  Conflict with coworker         7/10  Behavioral           |
|                                                                  |
|   [ Save Session ]          [ Practice Again ]                  |
+------------------------------------------------------------------+
```

#### Step-by-Step Flow

```
Step 1: Setup Screen (target: < 10 seconds to start)
        - Company picker (pre-filled if entered from application detail)
        - Category: All / Behavioral / Technical / System Design
        - Difficulty: All / Easy / Medium / Hard
        - Question count: 5 / 10 / 15 / Custom
        [ Start Practice ] button

Step 2: Question Screen
        - Question text displayed large (font-size: 1.5rem)
        - Timer: hidden by default, toggle to show; counts up
        - Answer textarea: plain text, 600-word soft limit
          (counter turns amber at 500w, red at 600w)
        - "Submit for Feedback" → fires POST /api/practice/evaluate
        - "Skip →" → records skip in session log, advances to next Q

Step 3: Evaluating State
        - Answer textarea replaced by pulsing placeholder:
          "Evaluating your answer..."
        - Submit + Skip buttons disabled
        - Timer pauses

Step 4: Feedback Screen
        - Score meter: animated fill 0→score on mount (0.4s ease-out)
        - Strengths list: bullet points from Claude
        - Improvements list: bullet points from Claude
        - "Reveal Model Answer" toggle: collapsed by default to
          prevent users from reading before answering
        - "Back to Question": re-shows answer for self-review
        - "Next Question →": advances; if last question shows summary

Step 5: Session Summary Screen
        - Displayed after final question feedback is dismissed
        - "Save Session" → POST /api/practice/sessions
          (saves all PracticeSessionLog entries)
        - "Practice Again" → returns to Setup Screen
          with same settings pre-filled
```

**Exit behaviour:** "Exit Practice" shown at top-left throughout. If session has started (at least one question answered), clicking Exit shows a confirmation: "Exit practice? Progress will be lost unless you save." with "Save & Exit" / "Exit Without Saving" / "Cancel".

---

### 3d. Cover Letter Generation

**Entry point:** Application detail page → "Cover Letters" tab → "Generate Cover Letter" button.

**Layout decision:** Two-panel layout on the same page. Inputs occupy 40% width (left); the editor occupies 60% width (right). This keeps the user's context (company, role, JD) visible while they review and edit the generated text.

#### Step-by-Step Flow

```
Step 1: User arrives at Cover Letters tab
        └─ If no versions exist: empty state with
           "Generate your first cover letter →" CTA
        └─ If versions exist: version dropdown shown,
           most recent version loaded in editor

Step 2: Two-panel layout renders:

  LEFT PANEL (40%)              RIGHT PANEL (60%)
  ┌──────────────────────┐     ┌─────────────────────────────┐
  │ Company   Google     │     │ Matched Skills              │
  │ Role      SWE L4     │     │ [Python] [Distributed Sys]  │
  │           (pre-fill) │     │ [Leadership] [API Design]   │
  │                      │     ├─────────────────────────────┤
  │ JD        [excerpt]  │     │                             │
  │           [View full]│     │  Cover letter text appears  │
  │                      │     │  here as it streams in...   │
  │ Your Profile         │     │                             │
  │ [pulled from /profile│     │  (TipTap editor — editable) │
  │  — edit in Settings] │     │                             │
  │                      │     │                             │
  │ Tone                 │     │                             │
  │ [Professional ▾]     │     ├─────────────────────────────┤
  │                      │     │ [v] Suggested Tweaks        │
  │ Company Notes        │     │  • Consider mentioning your │
  │ [optional textarea]  │     │    OSS contributions        │
  │                      │     │  • Add metrics to bullet 2  │
  │ [Generate Cover      │     └─────────────────────────────┘
  │  Letter]             │
  └──────────────────────┘

Step 3: "Generate Cover Letter" clicked
        └─ Right panel shows shimmer (full panel skeleton)
        └─ POST /api/cover-letter/generate (SSE stream)
        └─ As chunks arrive: shimmer replaced by text streaming
           into TipTap editor character by character
        └─ Matched Skills chips populate above editor once
           full response is received
        └─ "Suggested Tweaks" section populates after streamed
           body completes (second pass from Claude or appended JSON)

Step 4: User edits in TipTap editor
        └─ Autosave fires 2s after last keystroke
           (PATCH /api/cover-letter/{id}/draft)
        └─ Autosave does NOT create a new version
        └─ Status indicator in top-right of editor:
           "All changes saved" / "Saving..." / "Save failed"

Step 5: Action buttons (below or beside editor):
        [ Copy to Clipboard ]  [ Download .docx ]  [ Save Version ]

        "Save Version" → POST /api/cover-letter/{id}/versions
        └─ New entry appears in version dropdown
        └─ Default label: "Version N"
        └─ User can rename by clicking label in dropdown

Step 6: Version dropdown (top of editor panel):
        ┌─────────────────────────────────────────┐
        │ Viewing: Version 3 (saved Apr 14)    [▾]│
        ├─────────────────────────────────────────┤
        │ Version 3 (saved Apr 14)  ← current     │
        │ Version 2 (saved Apr 12)                 │
        │ Version 1 (saved Apr 10)                 │
        └─────────────────────────────────────────┘
        Switching versions replaces editor content without
        page navigation. Unsaved edits prompt: "Switch version?
        Unsaved changes will be lost." with "Save & Switch" / "Switch".
```

**Tone options:** Professional, Enthusiastic, Concise, Storytelling.

**Streaming implementation:** Claude response streamed via SSE. TipTap receives text chunks via a custom extension that appends to the document. Editor is read-only during streaming; becomes editable once streaming completes.

---

### 3e. Resume Tuning

**Route:** `/resume`

**Design decision:** Three distinct states on the same URL, with animated transitions (fade + slide). No wizard steps with separate URLs — back/forward browser navigation is not meaningful here and the URL remaining stable simplifies sharing and reload behaviour.

#### Step-by-Step Flow

```
STATE 1 — Upload
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│              ┌──────────────────────────────┐               │
│              │                              │               │
│              │   Drag & drop your resume    │               │
│              │   PDF or DOCX, max 5 MB      │               │
│              │                              │               │
│              │   [Browse Files]             │               │
│              └──────────────────────────────┘               │
│                                                              │
│  After file selected — extracted text preview appears:       │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Preview (first 300 chars)                           │   │
│  │  "John Smith | john@email.com | ..."                 │   │
│  │  [View Full Text ▾]                                  │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  Target Job:                                                 │
│  [Select saved application ▾]       — OR —                  │
│  [Paste job description directly]                            │
│                                                              │
│  [ Tune My Resume ]                                         │
│                                                              │
└──────────────────────────────────────────────────────────────┘

File validation (client-side before upload):
  - Extension must be .pdf or .docx
  - File size must be ≤ 5 MB
  - Validation errors shown inline beneath the drop zone

STATE 2 — Loading (SSE progress messages)

┌──────────────────────────────────────────────────────────────┐
│                                                              │
│              [animated spinner]                              │
│                                                              │
│              Parsing your resume...              ✓ done      │
│              Analyzing job description...        ● active    │
│              Rewriting for alignment...          ○ pending   │
│                                                              │
│              (progress messages arrive via SSE)              │
│                                                              │
│  [ Cancel ]  — cancels the SSE connection and returns        │
│               to State 1 with file still loaded              │
│                                                              │
└──────────────────────────────────────────────────────────────┘

STATE 3 — Results (side-by-side diff)

┌──────────────────────────────────────────────────────────────┐
│  Alignment Score  [==================>    ]  76 / 100        │
│                                                              │
│  ATS Keywords Added:  [Python] [Kubernetes] [CI/CD]         │
│  Missing Skills:      [Kafka] [Terraform]  ← red chips       │
│                                                              │
├─────────────────────────┬────────────────────────────────────┤
│  ORIGINAL               │  TUNED                             │
│  (grey background)      │  (white background)                │
│                         │                                    │
│  • Led backend team     │  • Led backend team of 8 engineers │
│    on API redesign      │    to redesign REST API, reducing  │
│                         │    p99 latency by 40%              │
│                     [changed bullet highlighted yellow]       │
│                         │                                    │
│  • Built CI pipeline    │  • Built CI/CD pipeline using      │
│                         │    GitHub Actions, cutting deploy  │
│                         │    time from 45m to 8m             │
│                         │                                    │
│  (unchanged lines       │  (unchanged lines rendered in      │
│   rendered in grey      │   normal weight)                   │
│   italic)               │                                    │
├─────────────────────────┴────────────────────────────────────┤
│  [v] Changes Log (collapsible)                               │
│  | Section    | Original                | Tuned              |
│  | Work Exp 1 | "Led backend team..."   | "Led backend of 8.."│
│  | Work Exp 2 | "Built CI pipeline"     | "Built CI/CD..."   │
│                                                              │
│  [ Edit Tuned Resume ]   [ Download .docx ]   [ Save Version]│
└──────────────────────────────────────────────────────────────┘

Edit Mode:
  - Right panel becomes a plain text editor
  - "Revert to AI Version" button always visible in top-right
    of the right panel
  - Revert prompts: "Discard edits and restore AI version?"
    with "Revert" / "Cancel"
```

**Upload flow (server-side):**
1. `POST /api/resume/upload` → multipart form → server extracts text, returns `{ resumeId, extractedText }`
2. `POST /api/resume/tune` → `{ resumeId, applicationId | jdText }` → SSE stream of progress + result
3. Result includes `{ tunedText, changesLog, alignmentScore, atsKeywordsAdded, missingSkills }`

---

## 4. Data Fetching Strategy

All data fetching uses **React Query** (TanStack Query). The strategy distinguishes between data that is cheap to pre-load and data that should only be fetched when explicitly needed.

### 4a. Eager Fetches — on Page Load (staleTime: 5 minutes)

These queries are initiated on app mount, before the user navigates to any specific page. They populate the sidebar counts and enable instant rendering of the Applications list and Dashboard.

| Query Key | Endpoint | Shape | Purpose |
|---|---|---|---|
| `['applications', 'list']` | `GET /api/applications` | `{ id, company, role, status, dateApplied }[]` | Applications table, sidebar count |
| `['user', 'profile']` | `GET /api/profile` | `{ name, skills[], careerSummary }` | Pre-fill cover letter inputs, settings page |
| `['companies', 'withCounts']` | `GET /api/companies?withQuestionCounts=true` | `{ companyId, name, questionCount }[]` | Question Bank page, AI suggestion pre-fill |

**staleTime: 5 minutes** — these are low-volatility datasets. The user's application list rarely changes from another tab. Refetch on window focus is enabled for `applications/list` only.

### 4b. On-Demand Fetches — on Navigation

These queries only fire when the user navigates to a specific entity page. They are never pre-fetched because they are large or highly specific.

| Trigger | Query Key | Endpoint | Shape |
|---|---|---|---|
| Open application detail | `['application', id]` | `GET /api/applications/{id}` | Full record with `jdText`, `rounds[]`, `coverLetters[]` |
| Open company question bank | `['questions', companyId]` | `GET /api/questions?companyId={id}` | Full question list with tags, difficulty, source |
| Open resume page | `['resume', 'versions']` | `GET /api/resume/versions` | `{ versionId, label, alignmentScore, createdAt, targetRole }[]` |
| Open practice setup | `['companies', 'withCounts']` | Already eager — no extra fetch | Use cached list |

### 4c. Never Pre-Fetched

The following are **always user-triggered** and never appear in any prefetch or background refetch logic:

- All Claude AI responses (cover letter generation, question suggestions, resume tuning, practice feedback)
- Resume diff results
- Any SSE stream

Rationale: these are expensive compute operations billed per call. Pre-fetching them would be both wasteful and meaningless (results depend on user-provided inputs that don't exist at page load).

---

## 5. Optimistic vs Wait-for-Server Updates

### Optimistic Updates (update UI immediately, reconcile in background)

For these operations the UI updates instantly. The pre-mutation state is snapshotted in React Query's cache and used for rollback if the server returns an error.

| Action | Optimistic behaviour | Rollback |
|---|---|---|
| Job application status change | Dropdown updates immediately | Status reverts + toast: "Failed to update status" |
| Add question manually | Question appears at top of list with [Verified] tag | Question removed + toast: "Failed to save question" |
| Mark question as "practiced" | Checkmark fills immediately | Checkmark reverts + toast |
| Dismiss an AI question suggestion | Card fades out immediately | Card re-appears + toast: "Failed to dismiss" |
| Save cover letter version | New version entry in dropdown with "Saving..." state | Entry removed + toast: "Save failed — try again" |

**Implementation pattern (React Query):**

```typescript
const mutation = useMutation({
  mutationFn: updateApplicationStatus,
  onMutate: async (newStatus) => {
    await queryClient.cancelQueries({ queryKey: ['applications', 'list'] });
    const previousData = queryClient.getQueryData(['applications', 'list']);
    queryClient.setQueryData(['applications', 'list'], (old) =>
      old.map(app => app.id === targetId ? { ...app, status: newStatus } : app)
    );
    return { previousData };
  },
  onError: (err, newStatus, context) => {
    queryClient.setQueryData(['applications', 'list'], context.previousData);
    toast.error('Failed to update status');
  },
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ['applications', 'list'] });
  },
});
```

### Wait-for-Server (show loading state, do not update until confirmed)

| Action | Loading state shown | Reason |
|---|---|---|
| All Claude AI calls | Spinner / shimmer / SSE progress bar | Non-deterministic; result is the new UI content |
| File upload (resume) | Progress bar + "Uploading..." | Wait for storage confirmation + text extraction ID |
| Delete application | Button shows spinner, row is NOT removed yet | Destructive and irreversible |
| Save tuned resume version | "Saving..." button state | Resume text + changesLog are large; want confirmation before showing in version list |

**Delete application confirmation flow:**
1. User clicks "Delete" → confirmation dialog appears ("This will permanently delete this application and all associated data.")
2. User confirms → button enters loading state
3. `DELETE /api/applications/{id}` fires
4. On success → row removed with exit animation
5. On failure → dialog closes, toast error shown

---

## 6. Question Bank Data Model Decision

### Design: Company-Scoped Question Pool

Questions are stored at the **company level**, not per application. A question like "Design a distributed cache" belongs to Google's question pool, not to any specific "Google — SWE L4 (April 2026)" application record.

```
companies
  └── questions  (companyId FK)
        ├── questionId
        ├── companyId
        ├── text
        ├── category        (BEHAVIORAL | TECHNICAL | SYSTEM_DESIGN)
        ├── difficulty      (EASY | MEDIUM | HARD)
        ├── source          (MY_INTERVIEW | AI_GENERATED | MANUAL)
        ├── isPublic        (false in MVP, future crowdsource flag)
        ├── aiGenerated     (boolean)
        ├── verified        (boolean — true when source = MY_INTERVIEW)
        └── createdAt

applications  (reference questions indirectly via practice sessions)

practice_session_logs
  ├── logId
  ├── questionId            FK → questions
  ├── applicationId         FK → applications (nullable — from global /practice)
  ├── answerText
  ├── feedbackScore         (1–10, INTEGER)
  ├── feedbackStrengths     (TEXT array / JSON)
  ├── feedbackImprovements  (TEXT array / JSON)
  ├── modelAnswerText       (stored to avoid regenerating)
  ├── skipped               (boolean)
  └── timestamp
```

### Why Company-Scoped (not Application-Scoped)

1. **Questions accumulate across applications.** If a user applies to Google in April 2026 and again in October 2026, all questions from both application cycles live in Google's pool. Practice for the second application immediately benefits from the first.

2. **Avoids duplication.** "Design a URL shortener" should not be duplicated across 3 different Google application records.

3. **Practice session still knows the context.** The `applicationId` FK on `PracticeSessionLog` is nullable. When the user enters practice from an application detail page, the session is tagged to that application. When from global `/practice`, it is null.

4. **Future-proof for crowdsourcing.** The `isPublic` flag means the same schema supports a future feature where verified questions are shared across users. This requires no schema migration — only a query predicate change.

### Question Bank Page vs Application Question Bank Tab

- `/questions/[companyId]` — shows the full company pool regardless of application
- Application detail → "Question Bank" tab — shows the same company pool, filtered to questions relevant to the application's role/stage (convenience filter, not a separate dataset)

---

## 7. Cover Letter Version History

### Storage Decision: Unlimited Versions (text is small)

Cover letter bodies are typically 400–600 words (~3–4 KB each). Storing unlimited versions is negligible in storage cost and provides meaningful undo/history to the user.

### Schema

```
cover_letter_versions
  ├── versionId       UUID PK
  ├── applicationId   FK → applications
  ├── createdAt       TIMESTAMP
  ├── updatedAt       TIMESTAMP
  ├── body            TEXT           (full cover letter HTML from TipTap)
  ├── label           VARCHAR(100)   (user-editable, default: "Version N")
  └── isDraft         BOOLEAN        (true for the auto-save working copy)
```

### Version Rules

| Event | Action |
|---|---|
| User clicks "Generate Cover Letter" | New draft version created (isDraft = true) |
| User edits text | PATCH updates `body` on current draft — no new version |
| Autosave (2s debounce) | PATCH updates `body` on current draft — no new version |
| User clicks "Save Version" | `isDraft` set to false, `label` set to "Version N", new draft created |
| User selects version from dropdown | Editor loads that version's `body`; current draft is preserved |

At most **one** record has `isDraft = true` per application at any time. This is the working copy.

**Label editing:** user can click a version label in the dropdown to rename it inline (e.g., rename "Version 2" to "Post-informational-interview"). PATCH `/api/cover-letter/versions/{versionId}/label`.

---

## 8. Resume Version History

### Storage Decision: Tuned Versions Only (original is immutable)

The original uploaded file (PDF/DOCX) is stored in object storage (e.g., S3 / Cloudflare R2) and is never modified. Each "Tune My Resume" run creates a new version record containing the tuned text and metadata.

### Schema

```
resume_versions
  ├── versionId            UUID PK
  ├── userId               FK → users (null in single-user MVP)
  ├── sourceApplicationId  FK → applications (nullable)
  ├── originalFileKey      VARCHAR  (object storage key for source file)
  ├── tunedResumeText      TEXT     (plain text or markdown of tuned resume)
  ├── changesLog           JSONB    [{ section, original, tuned }]
  ├── alignmentScore       INTEGER  (0–100)
  ├── atsKeywordsAdded     TEXT[]
  ├── missingSkills        TEXT[]
  ├── label                VARCHAR(100)  (default: "Version N — [Company]")
  └── createdAt            TIMESTAMP
```

### Version Limits

- **Soft limit: 10 versions per user.** When a new version would be the 11th, a warning banner is shown at the top of the results: "You have 10 saved versions. Delete an old version to keep your history tidy." The save is still allowed (hard block is not enforced in MVP).
- Reason for soft-only: deleting resume versions should be a deliberate user action; a hard block creating friction on the 11th tune would be frustrating.

### Version List Page

Accessed via the Resume page header: "View All Versions" link.

```
┌────────────────────────────────────────────────────────────────────┐
│  Resume Versions                                    [ + Tune New ] │
├──────────────────────┬────────────────┬───────┬────────┬──────────┤
│  Version             │  Target Role   │ Score │  Date  │  Actions │
├──────────────────────┼────────────────┼───────┼────────┼──────────┤
│  Version 3 — Google  │  SWE L4        │  76   │ Apr 14 │ [↓] [🗑] │
│  Version 2 — Meta    │  SWE E5        │  71   │ Apr 10 │ [↓] [🗑] │
│  Version 1 — Amazon  │  SDE II        │  68   │ Apr 02 │ [↓] [🗑] │
└──────────────────────┴────────────────┴───────┴────────┴──────────┘
```

`[↓]` triggers download as `.docx`. `[🗑]` triggers delete confirmation before removal.

---

## 9. Mobile Considerations

### Breakpoint: 768 px

Below 768 px the left sidebar is replaced by a **bottom tab bar** with 5 icons. Settings moves to a hamburger/overflow menu accessible from the top-right of the header.

```
Bottom tab bar (mobile):
+------------------------------------------+
|  [#]Dash  [B]Apps  [?]Q's  [>]Prac  [F]Resume  |
+------------------------------------------+
```

Settings is accessible via a "..." or hamburger icon in the top-right navigation strip.

### Mobile-Specific Layout Adjustments

| Feature | Desktop | Mobile (< 768px) |
|---|---|---|
| Cover letter generation | Two-panel (40/60 split) | Stacked vertically: inputs above, editor below; inputs collapsible via accordion |
| Resume tuner diff view | Side-by-side (50/50) | Toggle tabs: "Original" / "Tuned" — only one panel visible at a time |
| Practice mode | Full-screen, timer + textarea | Full-screen; textarea height constrained to 50vh; submit button always visible (sticky footer) |
| Application form | Inline, single column | Inline, single column (no change — already narrow) |
| Question bank | Tab list + side panel for AI | Side panel becomes a bottom sheet |

### Touch Targets

All interactive elements have a minimum touch target of 44 × 44 px on mobile. Action buttons (Submit, Generate, Save) are full-width on screens < 480 px.

### Performance on Mobile

- The question bank AI suggestions side panel (bottom sheet on mobile) loads lazily — its component is not mounted until first open
- TipTap editor for cover letters is loaded lazily (dynamic import) on all screen sizes to avoid including it in the initial bundle

---

## 10. Multi-User Phase Changes

The single-user MVP operates with a trusted `X-User-Id` header and no authentication layer. The multi-user phase introduces real authentication, user-scoped data isolation, and shared public resources. The changes below are explicitly scoped to avoid any unplanned work.

### 10a. Frontend Changes

#### New Routes

| Route | Purpose |
|---|---|
| `/auth/login` | Email + password (or OAuth) login form |
| `/auth/signup` | Registration form: name, email, password |
| `/auth/forgot-password` | Password reset request |

These routes use the `layout="auth"` flag — no sidebar, no context bar. Centered card layout.

#### AuthGuard Component

All feature routes are wrapped in `<AuthGuard>`. If no valid session token is present, the user is redirected to `/auth/login` with `?redirect=` set to the attempted route.

```typescript
// Route wrapping pattern
<Route path="/applications" element={<AuthGuard><ApplicationsPage /></AuthGuard>} />
```

#### Navigation Changes

The user avatar in the top strip (present but inert in MVP) becomes a dropdown menu:

```
[Avatar]  ▾
  Profile Settings
  ──────────────
  Sign Out
```

#### Empty State Before Login

Before login the user sees a **landing/marketing page** at `/`, not the dashboard. The landing page has CTAs linking to `/auth/signup`. All `/app/*` routes redirect to login if unauthenticated.

#### Profile API Migration

In the MVP, user profile (name, skills, career summary) is stored in `localStorage` and edited in `/settings`. In the multi-user phase:

- Profile data moves to the `users` table in the database
- `GET /api/profile` and `PATCH /api/profile` become authenticated endpoints
- The settings form POSTs to the API instead of writing to `localStorage`
- On first signup: profile fields are empty; user is prompted to complete them via a one-time onboarding step (not a blocker — skippable)

### 10b. Backend Changes

#### Database

```sql
-- New table
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       VARCHAR(255) UNIQUE NOT NULL,
  name        VARCHAR(255),
  skills      TEXT[],
  career_summary TEXT,
  created_at  TIMESTAMP DEFAULT now(),
  updated_at  TIMESTAMP DEFAULT now()
);

-- All user-owned tables gain real FK
ALTER TABLE applications    ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE resume_versions ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE CASCADE;
-- (cover_letter_versions are scoped via applicationId → already user-scoped)
-- (practice_session_logs are scoped via applicationId → already user-scoped)
-- questions remain company-scoped (shared)
```

#### Query Changes

Every repository method gains a `userId` predicate:

```java
// Before (MVP)
public List<Application> findAll() {
    return repo.findAll();
}

// After (multi-user)
public List<Application> findAll(UUID userId) {
    return repo.findByUserId(userId);
}
```

The `userId` is extracted from the validated JWT in a `@CurrentUser` annotation, not from a request header.

#### Spring Security

| Concern | MVP | Multi-User |
|---|---|---|
| Identity | `X-User-Id: local` header (trusted) | JWT Bearer token, validated via Spring Security filter chain |
| Token issuing | N/A | `/auth/login` endpoint returns signed JWT (RS256, 24h expiry) + refresh token (7d) |
| Token refresh | N/A | `/auth/refresh` endpoint |
| Password storage | N/A | BCrypt (cost factor 12) |

#### Rate Limiting

| Concern | MVP | Multi-User |
|---|---|---|
| Rate limit key | IP address | `userId` extracted from JWT |
| Benefit | Users on shared IPs (office, VPN) don't share quota | Each user has their own quota |

#### Shared vs Private Data

| Data type | Visibility |
|---|---|
| Questions where `isPublic = true` | Readable by all authenticated users |
| Questions where `isPublic = false` | Readable only by creating user |
| Applications | Always user-scoped |
| Cover letters | Always user-scoped (via applicationId) |
| Practice session logs | Always user-scoped (via applicationId or direct userId) |
| Resume versions | Always user-scoped |
| Company metadata (name, etc.) | Shared — readable by all authenticated users |

The `isPublic` flag on questions enables a future crowdsourced question bank without a schema migration. In the multi-user launch, all AI-generated questions default to `isPublic = false`. A future "Contribute to Community" toggle will flip this.

---

*This document covers UX flows, data fetching, and architecture decisions as of the initial design phase (April 2026). It is a living reference — update sections as implementation decisions are revised.*
