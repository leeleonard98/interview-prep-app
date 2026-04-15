import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  // Phase 1: single-user — always allow through
  // Phase 3 (Clerk): import { authMiddleware } from '@clerk/nextjs'; return authMiddleware()(request, event)
  // Phase 3 (NextAuth): validate getToken(request), redirect to /auth/login if null
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
