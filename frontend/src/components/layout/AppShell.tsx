'use client'
import { type ReactNode } from 'react'
import Sidebar from './Sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'

interface AppShellProps {
  children: ReactNode
  bare?: boolean  // hides sidebar for practice mode
}

export default function AppShell({ children, bare = false }: AppShellProps) {
  if (bare) {
    return (
      <TooltipProvider>
        <div className="min-h-screen bg-gray-50">{children}</div>
      </TooltipProvider>
    )
  }

  return (
    <TooltipProvider>
      <div className="flex h-screen overflow-hidden bg-gray-50">
        {/* Sidebar — hidden on mobile */}
        <div className="hidden md:flex md:flex-shrink-0">
          <Sidebar />
        </div>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </TooltipProvider>
  )
}
