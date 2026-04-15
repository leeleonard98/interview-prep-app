---
name: Next.js 16 Breaking Changes
description: Critical Next.js 16 migration notes that affect code written for this project -- middleware to proxy rename, async params, Turbopack default
type: reference
---

Key Next.js 16 breaking changes relevant to this project:

1. **middleware.ts renamed to proxy.ts** -- the export must be named `proxy`, not `middleware`. File goes at `src/proxy.ts` (same level as `app`).
2. **Async Request APIs** -- `params` and `searchParams` in pages/layouts are now `Promise` types that must be awaited. No synchronous access. However, `useParams()` in client components is NOT async -- it returns `T` synchronously. Do not wrap `useParams()` with `React.use()`.
3. **Turbopack is default** -- no `--turbopack` flag needed for `next dev` or `next build`.
4. **PageProps / LayoutProps helpers** -- globally available type helpers like `PageProps<'/blog/[slug]'>` for typed params.
5. **`next lint` removed** -- use ESLint CLI directly.

**How to apply:** Always check `node_modules/next/dist/docs/` for current API conventions before writing routing code, middleware, or pages with dynamic segments. The docs at that path are authoritative for the installed version.
