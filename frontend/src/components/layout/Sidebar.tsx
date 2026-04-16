'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Briefcase,
  BookOpen,
  Brain,
  FileText,
  Code2,
  Terminal,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/lib/store/uiStore'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ThemeToggle } from '@/components/ThemeToggle'

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/applications', label: 'Applications', icon: Briefcase },
  { href: '/questions', label: 'Question Bank', icon: BookOpen },
  { href: '/coding', label: 'Problems', icon: Code2 },
  { href: '/code', label: 'Code Editor', icon: Terminal },
  { href: '/practice', label: 'Practice', icon: Brain },
  { href: '/resume', label: 'Resume', icon: FileText },
]

interface SidebarProps {
  mobileOpen?: boolean
  onMobileClose?: () => void
}

export default function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname()
  const { sidebarCollapsed, toggleSidebar } = useUIStore()

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col bg-card border-r border-border transition-all duration-200',
          'md:relative md:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
          sidebarCollapsed ? 'w-16' : 'w-56'
        )}
      >
        {/* Logo */}
        <div className={cn('flex items-center h-14 px-4 border-b border-border', sidebarCollapsed && 'justify-center px-2')}>
          {!sidebarCollapsed && (
            <span className="font-semibold text-foreground truncate">Interview Prep</span>
          )}
          {sidebarCollapsed && <Brain className="w-5 h-5 text-muted-foreground" />}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || (href !== '/' && pathname.startsWith(href))
            const linkClasses = cn(
              'flex items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-accent text-accent-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              sidebarCollapsed && 'justify-center px-2'
            )
            if (sidebarCollapsed) {
              return (
                <Tooltip key={href}>
                  <TooltipTrigger
                    render={<Link href={href} className={linkClasses} onClick={onMobileClose} />}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="right">{label}</TooltipContent>
                </Tooltip>
              )
            }
            return (
              <Link key={href} href={href} className={linkClasses} onClick={onMobileClose}>
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </Link>
            )
          })}

          <Separator className="my-2" />

          {(() => {
            const isSettingsActive = pathname === '/settings'
            const settingsClasses = cn(
              'flex items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors',
              isSettingsActive
                ? 'bg-accent text-accent-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              sidebarCollapsed && 'justify-center px-2'
            )
            if (sidebarCollapsed) {
              return (
                <Tooltip>
                  <TooltipTrigger
                    render={<Link href="/settings" className={settingsClasses} onClick={onMobileClose} />}
                  >
                    <Settings className="w-4 h-4 shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="right">Settings</TooltipContent>
                </Tooltip>
              )
            }
            return (
              <Link href="/settings" className={settingsClasses} onClick={onMobileClose}>
                <Settings className="w-4 h-4 shrink-0" />
                <span>Settings</span>
              </Link>
            )
          })()}
        </nav>

        {/* Theme toggle */}
        <div className={cn('px-2', sidebarCollapsed && 'px-1')}>
          {!sidebarCollapsed && <ThemeToggle />}
        </div>

        {/* Collapse toggle (desktop only) */}
        <div className="p-2 border-t border-border hidden md:block">
          <button
            onClick={toggleSidebar}
            className="flex w-full items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </aside>
    </>
  )
}
