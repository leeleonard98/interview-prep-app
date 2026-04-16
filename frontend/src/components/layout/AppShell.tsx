'use client'
import { useState, type ReactNode } from 'react'
import { Menu } from 'lucide-react'
import Sidebar from './Sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'

interface AppShellProps {
  children: ReactNode
  bare?: boolean  // hides sidebar for practice mode
}

export default function AppShell({ children, bare = false }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  if (bare) {
    return (
      <TooltipProvider>
        <div className="min-h-screen bg-background">{children}</div>
      </TooltipProvider>
    )
  }

  return (
    <TooltipProvider>
      <div className="flex h-screen overflow-hidden bg-background">
        {/* Sidebar */}
        <div className="md:flex md:flex-shrink-0">
          <Sidebar mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
        </div>

        {/* Main content */}
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Mobile top bar */}
          <div className="md:hidden flex items-center justify-between px-4 h-14 border-b border-border bg-card">
            <span className="font-semibold text-sm text-foreground">Interview Prep</span>
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5 text-foreground" />
            </button>
          </div>

          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
