---
name: Frontend Foundation Architecture
description: Key architectural decisions for the interview-prep frontend including Next.js 16, Tailwind v4, shadcn v4, and the complete file structure
type: project
---

The frontend foundation was scaffolded on 2026-04-15 with the following stack and decisions:

- **Next.js 16.2.3** with App Router (NOT Pages Router)
- **React 19.2.4**
- **Tailwind CSS v4** with `@import 'tailwindcss'` syntax (NOT v3 `@tailwind` directives)
- **shadcn v4** using `@base-ui/react` (NOT Radix UI) -- components use `render` prop instead of `asChild`
- **TanStack React Query v5** for server state
- **Zustand v5** for client UI state
- **lucide-react** for icons

**Why:** This stack was chosen to provide a modern, type-safe, minimalist foundation for a productivity app serving stressed job seekers.

**How to apply:**
- When creating components, use `render` prop (not `asChild`) with `@base-ui/react` primitives
- The `cn` utility lives at `@/lib/utils` (shadcn default), NOT at `@/lib/utils/cn`
- Next.js 16 uses `proxy.ts` instead of `middleware.ts` for request interception
- Tailwind v4 globals.css must keep the shadcn theme variables -- never replace with v3 directives
- Font setup: `Inter` from `next/font/google` applied via `className` on `<html>`
