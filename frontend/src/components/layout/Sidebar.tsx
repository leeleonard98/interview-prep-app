'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Briefcase,
  BookOpen,
  Brain,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/lib/store/uiStore'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/applications', label: 'Applications', icon: Briefcase },
  { href: '/questions', label: 'Question Bank', icon: BookOpen },
  { href: '/practice', label: 'Practice', icon: Brain },
  { href: '/resume', label: 'Resume', icon: FileText },
]

export default function Sidebar() {
  const pathname = usePathname()
  const { sidebarCollapsed, toggleSidebar } = useUIStore()

  return (
    <aside
      className={cn(
        'flex flex-col h-full bg-white border-r border-gray-200 transition-all duration-200',
        sidebarCollapsed ? 'w-16' : 'w-56'
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center h-14 px-4 border-b border-gray-200', sidebarCollapsed && 'justify-center px-2')}>
        {!sidebarCollapsed && (
          <span className="font-semibold text-gray-900 truncate">Interview Prep</span>
        )}
        {sidebarCollapsed && <Brain className="w-5 h-5 text-gray-700" />}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || (href !== '/' && pathname.startsWith(href))
          const linkClasses = cn(
            'flex items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors',
            isActive
              ? 'bg-gray-100 text-gray-900'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
            sidebarCollapsed && 'justify-center px-2'
          )
          if (sidebarCollapsed) {
            return (
              <Tooltip key={href}>
                <TooltipTrigger
                  render={<Link href={href} className={linkClasses} />}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                </TooltipTrigger>
                <TooltipContent side="right">{label}</TooltipContent>
              </Tooltip>
            )
          }
          return (
            <Link key={href} href={href} className={linkClasses}>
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
              ? 'bg-gray-100 text-gray-900'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
            sidebarCollapsed && 'justify-center px-2'
          )
          if (sidebarCollapsed) {
            return (
              <Tooltip>
                <TooltipTrigger
                  render={<Link href="/settings" className={settingsClasses} />}
                >
                  <Settings className="w-4 h-4 shrink-0" />
                </TooltipTrigger>
                <TooltipContent side="right">Settings</TooltipContent>
              </Tooltip>
            )
          }
          return (
            <Link href="/settings" className={settingsClasses}>
              <Settings className="w-4 h-4 shrink-0" />
              <span>Settings</span>
            </Link>
          )
        })()}
      </nav>

      {/* Collapse toggle */}
      <div className="p-2 border-t border-gray-200">
        <button
          onClick={toggleSidebar}
          className="flex w-full items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-50 hover:text-gray-600 transition-colors"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  )
}
