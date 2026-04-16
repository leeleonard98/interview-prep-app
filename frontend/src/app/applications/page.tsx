'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import JobList from '@/components/jobs/JobList'
import { useJobs } from '@/lib/hooks/useJobs'
import { cn } from '@/lib/utils'
import type { JobStatus } from '@/lib/types/job'

type FilterKey = 'ALL' | 'APPLIED' | 'PHONE_SCREEN' | 'INTERVIEWING' | 'OFFER' | 'REJECTED'

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'APPLIED', label: 'Applied' },
  { key: 'PHONE_SCREEN', label: 'Phone Screen' },
  { key: 'INTERVIEWING', label: 'Round 1+' },
  { key: 'OFFER', label: 'Offer' },
  { key: 'REJECTED', label: 'Rejected' },
]

const INTERVIEWING_STATUSES: Set<JobStatus> = new Set([
  'ROUND_1', 'ROUND_2', 'ROUND_3', 'FINAL_ROUND',
])

export default function ApplicationsPage() {
  const { data: jobs, isLoading } = useJobs()
  const [filter, setFilter] = useState<FilterKey>('ALL')

  const filteredJobs = useMemo(() => {
    if (!jobs) return undefined
    if (filter === 'ALL') return jobs
    if (filter === 'INTERVIEWING') return jobs.filter((j) => INTERVIEWING_STATUSES.has(j.status))
    return jobs.filter((j) => j.status === filter)
  }, [jobs, filter])

  return (
    <AppShell>
      <PageHeader
        title="Applications"
        description="Track your job applications"
        actions={
          <Button nativeButton={false} render={<Link href="/applications/new" />}>
            + New
          </Button>
        }
      />
      <div className="px-4 sm:px-6 py-6 space-y-4">
        {/* Status filter row */}
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                filter === f.key
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <JobList jobs={filteredJobs} isLoading={isLoading} />
      </div>
    </AppShell>
  )
}
