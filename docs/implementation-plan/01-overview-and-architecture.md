# Interview Prep MS — Overview and Architecture

**Document version:** 1.0  
**Date:** 2026-04-15  
**Status:** Living document — update as decisions evolve

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [High-Level Architecture](#3-high-level-architecture)
4. [Repository Structure](#4-repository-structure)
5. [Multi-User Extensibility Strategy](#5-multi-user-extensibility-strategy)
6. [Build Sequence (Phases)](#6-build-sequence-phases)
7. [Key Design Decisions](#7-key-design-decisions)

---

## 1. Project Overview

**Application name:** Interview Prep MS

### Purpose

Interview Prep MS is a personal productivity tool for job seekers. It combines three capabilities that are typically spread across multiple disconnected tools:

| Capability | Description |
|---|---|
| **Job application tracking** | Log and track applications by company, role, status, and timeline |
| **Interview preparation** | Maintain a question bank scoped to companies, practice answering with AI feedback |
| **Document tuning** | Generate cover letters and tune resumes against specific job descriptions using AI |

### Initial Scope

The application is built for a **single authenticated user** initially. Every architectural decision, however, is made with multi-user extensibility in mind. Adding real authentication and multi-tenancy in Phase 3 should require zero schema migrations and minimal code changes to business logic.

---

## 2. Tech Stack

### Frontend

| Technology | Version | Role |
|---|---|---|
| Next.js | 14+ (App Router) | React framework, SSR, API proxy routes |
| TypeScript | 5+ | Type safety across the entire frontend |
| Tailwind CSS | 3+ | Utility-first styling |
| shadcn/ui | latest | Unstyled, copy-paste component library |
| TanStack Query | v5 | Server state management, caching, background refetch |
| Zustand | v4 | Lightweight client-only UI state (modals, sidebar, etc.) |
| Lucide Icons | latest | Icon set, consistent with shadcn/ui defaults |

### Backend

| Technology | Version | Role |
|---|---|---|
| Java | 21 | Runtime |
| Spring Boot | 3.2+ | Application framework |
| Spring Data JPA | (via Boot) | Repository abstraction over Hibernate |
| Hibernate | (via Boot) | ORM |
| PostgreSQL | 15+ | Primary relational database |
| Flyway | 9+ | Versioned schema migrations |

### AI

| Technology | Details |
|---|---|
| Anthropic Claude API | Model: `claude-sonnet-4-5` |
| Integration point | Java backend only — never called directly from the browser |
| Use cases | Practice answer feedback, question suggestions, cover letter generation (streaming), resume diff/tuning |

### File Storage

| Stage | Implementation |
|---|---|
| Phase 1 & 2 | Local disk storage |
| Phase 3+ | S3-compatible object storage |
| Abstraction | `StorageProvider` interface — swap implementations without touching business logic |

---

## 3. High-Level Architecture

### Request Flow

```
Browser (Next.js client components)
    │
    │  HTTP (fetch / TanStack Query)
    ▼
Next.js Server (App Router)
    ├── Server Components — SSR data fetching, rendered HTML
    └── API Route Handlers (/api/proxy/*)
            │  Injects X-User-Id header
            │  HTTP (fetch)
            ▼
        Java Spring Boot (REST API)
            ├── Controllers → Services → Repositories
            ├── PostgreSQL (via JPA/Hibernate + Flyway schema)
            └── Anthropic Claude API (server-to-server, never exposed to browser)
```

### Rules of the Road

1. **Claude API calls never originate from the browser.** All AI interactions are initiated by the Java backend. The frontend sends a request to the Next.js proxy, which forwards it to Spring Boot, which then calls Claude. This keeps the API key server-side and enables centralized logging, rate limiting, and future cost attribution per user.

2. **The Next.js API proxy layer is the auth injection point.** Today it adds a hardcoded stub `X-User-Id: 1` header. When JWT auth is added in Phase 3, this layer swaps to extracting the claim from the verified token — the Java backend does not change.

3. **Spring Boot is the single source of truth for business logic.** Next.js server components may call Spring Boot directly during SSR for initial page data, avoiding a client-side waterfall. All mutations go through the proxy routes.

### Component Responsibilities

| Component | Responsibilities | Does NOT do |
|---|---|---|
| Next.js client components | UI interaction, optimistic updates, streaming response display | Business logic, auth decisions |
| Next.js server components | Initial SSR data fetch, metadata, layout | Mutations, AI calls |
| Next.js API routes (`/api/proxy/*`) | Request forwarding, header injection, response streaming passthrough | Business logic, DB access |
| Spring Boot controllers | Request validation, response shaping | Direct DB queries |
| Spring Boot services | Business logic, orchestration, Claude API calls | HTTP concerns |
| Spring Boot repositories | DB queries, always scoped by `userId` | Business logic |
| PostgreSQL | Persistent data | — |
| Claude API | AI generation | — |

### Streaming

Cover letter generation and resume tuning use streaming responses. The flow is:

```
Browser (EventSource / ReadableStream)
    ← Next.js API route (passthrough stream)
        ← Spring Boot (Server-Sent Events or chunked transfer)
            ← Claude API (streaming response)
```

Spring Boot reads Claude's streaming response and forwards it as SSE. The Next.js API route passes it through without buffering. The browser renders tokens as they arrive.

---

## 4. Repository Structure

The project lives in a single monorepo. There is no Nx or Turborepo tooling at this stage — the two apps are independent and coordinated only by `docker-compose.yml` for local development.

```
interview-prep-ms/
├── frontend/                        # Next.js application
│   ├── app/                         # App Router pages and layouts
│   │   ├── (dashboard)/             # Route group — authenticated shell
│   │   │   ├── applications/        # Application tracker pages
│   │   │   ├── questions/           # Question bank pages
│   │   │   ├── practice/            # AI practice session pages
│   │   │   ├── cover-letter/        # Cover letter generation pages
│   │   │   └── resume/              # Resume tuning pages
│   │   ├── api/
│   │   │   └── proxy/               # Next.js API proxy routes
│   │   │       └── [...path]/
│   │   │           └── route.ts     # Catch-all proxy + X-User-Id injection
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/                      # shadcn/ui copy-pasted components
│   │   └── (feature-specific)/
│   ├── lib/
│   │   ├── api-client.ts            # Typed fetch wrappers targeting proxy routes
│   │   └── utils.ts
│   ├── hooks/                       # TanStack Query hooks per feature domain
│   ├── store/                       # Zustand stores (UI state only)
│   ├── middleware.ts                 # Auth stub — route matchers ready for Phase 3
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── backend/                         # Spring Boot application
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/interviewprepms/
│   │   │   │   ├── application/     # Feature: job applications
│   │   │   │   ├── question/        # Feature: question bank
│   │   │   │   ├── practice/        # Feature: AI practice sessions
│   │   │   │   ├── document/        # Feature: cover letters & resumes
│   │   │   │   ├── ai/              # Claude API client + prompt builders
│   │   │   │   ├── storage/         # StorageProvider interface + implementations
│   │   │   │   ├── user/            # UserContextHolder
│   │   │   │   └── config/          # Spring beans, CORS, security (open for Phase 1-2)
│   │   │   └── resources/
│   │   │       ├── application.yml
│   │   │       └── db/migration/    # Flyway SQL migration files (V1__, V2__, ...)
│   │   └── test/
│   ├── build.gradle (or pom.xml)
│   └── Dockerfile
│
├── docs/
│   └── implementation-plan/
│       ├── 01-overview-and-architecture.md   # this file
│       ├── 02-database-schema.md
│       ├── 03-api-contracts.md
│       ├── 04-frontend-structure.md
│       └── 05-ai-integration.md
│
└── docker-compose.yml               # PostgreSQL + backend + frontend for local dev
```

### docker-compose.yml — Local Development Services

| Service | Port | Notes |
|---|---|---|
| `postgres` | 5432 | PostgreSQL 15, persistent volume |
| `backend` | 8080 | Spring Boot, hot-reload via spring-boot-devtools |
| `frontend` | 3000 | Next.js dev server, proxies `/api/proxy/*` to `backend:8080` |

---

## 5. Multi-User Extensibility Strategy

The application starts with a single implicit user. The strategy is to build as though multi-user already exists, using a stub identity that is swappable with a real JWT claim in Phase 3.

### Database Layer

- Every entity table has a non-nullable `user_id` column (type `BIGINT` or `UUID` — decide at schema time and stay consistent).
- `user_id` is set by the `UserContextHolder` in the service layer, not by the caller.
- There is no `users` table in Phase 1 or 2. The stub user ID is a constant (e.g., `1L`). The foreign key constraint is deferred to Phase 3 when the `users` table is added via Flyway migration.

```sql
-- Example: Every entity follows this pattern
CREATE TABLE application (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT       NOT NULL,   -- FK to users(id) added in Phase 3 migration
    company     VARCHAR(255) NOT NULL,
    role        VARCHAR(255) NOT NULL,
    status      VARCHAR(50)  NOT NULL,
    applied_at  DATE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_application_user_id ON application(user_id);
```

### UserContextHolder

A request-scoped Spring bean that reads the `X-User-Id` header and exposes `getCurrentUserId()`. In Phase 3, the implementation is swapped to read from the JWT `SecurityContext` — the interface and all call sites remain identical.

```java
// Phase 1-2: reads header
@Component
@RequestScope
public class UserContextHolder {
    private final HttpServletRequest request;

    public Long getCurrentUserId() {
        String header = request.getHeader("X-User-Id");
        return header != null ? Long.parseLong(header) : 1L; // stub fallback
    }
}

// Phase 3: reads JWT claim — same interface, zero call-site changes
```

### Repository Pattern

All Spring Data JPA repositories expose `findByIdAndUserId` and `findAllByUserId` variants. Direct `findById` is never called from service code, preventing cross-user data leaks.

```java
// Correct — always scoped
Optional<Application> findByIdAndUserId(Long id, Long userId);
List<Application> findAllByUserId(Long userId);

// Prohibited in service code — no userId scope
Optional<Application> findById(Long id);  // DO NOT USE in services
```

### Company Question Bank — Public Flag

The `question` table has an `is_public` boolean (default `false`). In Phase 1-2, all questions are private to the stub user. In Phase 3, questions marked `is_public = true` form the shared company question pool that all users can browse. Queries for private questions filter on `user_id`; queries for the public pool filter on `is_public = true`.

### Frontend Middleware

`middleware.ts` in the Next.js root is scaffolded from day one with route matchers for the protected dashboard group. In Phase 1-2 it is a passthrough. In Phase 3 it validates the session token and redirects to `/login` for unauthenticated requests.

```typescript
// middleware.ts — Phase 1-2 stub, ready for Phase 3
export const config = {
  matcher: ['/(dashboard)/:path*', '/api/proxy/:path*'],
};

export function middleware(request: NextRequest) {
  // Phase 3: verify JWT, redirect if invalid
  // Phase 1-2: passthrough
  return NextResponse.next();
}
```

---

## 6. Build Sequence (Phases)

### Phase 1 — Core CRUD (No AI)

**Goal:** A fully functional application tracker and question bank with no AI dependencies. Deployable and usable on its own.

| Area | Deliverables |
|---|---|
| Infrastructure | docker-compose, Flyway baseline migration, Spring Boot skeleton, Next.js skeleton |
| Application tracker | Create / read / update / delete job applications; status pipeline (Applied, Screening, Interview, Offer, Rejected) |
| Question bank | Company-scoped questions; tags; difficulty; notes; CRUD |
| User settings | Stub user preferences (default resume, default tone for cover letters) |
| Frontend shell | Dashboard layout, sidebar navigation, TanStack Query setup, Zustand setup, shadcn/ui baseline |

**Exit criteria:** A developer can track applications and manage a question bank with no errors. No AI calls exist in the codebase.

---

### Phase 2 — AI Features

**Goal:** Layer all AI-powered features on top of the Phase 1 foundation.

| Feature | Description | Claude interaction |
|---|---|---|
| Practice feedback | User submits a written answer to a question; Claude returns structured feedback (clarity, depth, STAR alignment, suggestions) | Single-turn, JSON response |
| Question suggestions | Given a company name and role, Claude suggests relevant questions to add to the question bank | Single-turn, JSON array |
| Cover letter generation | Given a job description and user resume, Claude generates a tailored cover letter | Streaming, SSE |
| Resume tuner | Given a job description and resume, Claude returns targeted edits with a diff view | Single-turn, structured diff format |

**Exit criteria:** All four AI features work end-to-end, including streaming for cover letter generation. API key is never observable in browser network traffic.

---

### Phase 3 — Multi-User

**Goal:** Promote the application to support multiple real users with proper authentication.

| Area | Deliverables |
|---|---|
| `users` table | Flyway migration adds `users` table, backfills stub user, adds FK constraints |
| JWT authentication | Spring Security + JWT filter; Next.js middleware validates session |
| Registration / login | Email + password or OAuth provider (TBD) |
| `UserContextHolder` swap | Replace header-based stub with JWT claim reader |
| Shared question pool | Query layer for `is_public = true` questions across all users |
| Rate limiting | Per-user Claude API rate limits to control costs |

**Exit criteria:** Two independent users can log in, see only their own data, and use the shared company question pool without seeing each other's private data.

---

## 7. Key Design Decisions

### Why company-scoped question bank (not per-application)?

Questions like "Tell me about a time you handled conflict" appear across many interviews at the same company and across roles. Scoping to a company rather than a specific application:

- Lets a user build up a reusable answer library for each company over multiple application cycles.
- Avoids duplicating questions across applications at the same company.
- Enables the Phase 3 public question pool (questions donated by multiple users for the same company) naturally, since the company is the shared key.

A question can optionally be linked to a specific application for context, but the primary parent is always the company.

---

### Why all Claude calls through the Java backend?

1. **API key security.** The Anthropic API key never leaves the server. A browser-initiated call would expose it in network traffic or client-side environment variables.
2. **Centralized control.** Rate limiting, cost tracking, prompt versioning, and logging are all in one place.
3. **Prompt confidentiality.** System prompts and prompt engineering are not visible to the client.
4. **Phase 3 readiness.** Per-user quotas and cost attribution are trivial to add in a single service layer.

---

### Why Flyway over `spring.jpa.hibernate.ddl-auto=create`?

| Concern | `ddl-auto=create` | Flyway |
|---|---|---|
| Production safety | Drops and recreates schema on startup — catastrophic in prod | Applies only new, versioned migrations |
| Auditability | No history of schema changes | Every change is a versioned, committed SQL file |
| Rollback | Manual, error-prone | Explicit rollback scripts (or undo migrations) |
| Team collaboration | Conflicts are invisible | Conflicts are caught at migration version time |
| Data preservation | Destroys data on restart | Preserves all existing data |

`ddl-auto` is set to `validate` in all environments so Hibernate confirms the schema matches entity mappings without touching it.

---

### Why TanStack Query for server state?

Next.js App Router introduces server components, but the dashboard is interaction-heavy (status updates, inline edits, optimistic UI). TanStack Query provides:

- **Automatic background refetch** — the application list stays fresh without manual polling.
- **Optimistic mutations** — status changes feel instant; rollback on error is built in.
- **Request deduplication** — multiple components requesting the same data in the same render share one network request.
- **Cache invalidation** — after a mutation, targeted query invalidation keeps the UI consistent without a full page reload.

Zustand is used only for purely client-side UI state (open/close states, selected tabs, draft text in progress) that has no server representation.

---

### Why the X-User-Id header pattern?

The pattern mirrors exactly what will happen in Phase 3 with a JWT:

- In Phase 3, the Next.js middleware verifies the JWT and extracts the `sub` claim.
- It then sets `X-User-Id: <userId>` (or passes the full token for the backend to verify — TBD).
- The `UserContextHolder` in Spring Boot reads the same header.

This means the Java backend sees an identical interface in Phase 1-2 and Phase 3. No service-layer or repository-layer code changes when auth is added. The only change is in the Next.js middleware (from passthrough to token verification) and the `UserContextHolder` implementation (from header read to JWT claim extraction).

---

### Why shadcn/ui?

shadcn/ui is not a component library in the traditional sense — it is a collection of copy-paste components built on Radix UI primitives and styled with Tailwind.

| Property | Benefit |
|---|---|
| No vendor lock-in | Components live in your codebase; no dependency to upgrade or break |
| Full customizability | Tailwind classes are in your files — change anything without fighting a library's CSS |
| Accessibility | Built on Radix UI, which handles ARIA, keyboard navigation, and focus management |
| Consistency | All components share the same design tokens via `tailwind.config.ts` |
| Incremental adoption | Add only the components you need; no bundle bloat from unused components |

The trade-off is that upstream fixes require manual incorporation. Given the project's scope and the stability of the chosen components (buttons, forms, dialogs, tables), this is an acceptable trade-off.

---

*Next document: [02-database-schema.md](./02-database-schema.md)*
