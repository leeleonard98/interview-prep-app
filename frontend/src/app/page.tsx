'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import JobList from '@/components/jobs/JobList'
import { useJobs } from '@/lib/hooks/useJobs'
import type { Job } from '@/lib/types/job'

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card size="sm">
      <CardHeader>
        <p className="text-xs text-muted-foreground">{label}</p>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  )
}

function StatsSkeleton() {
  return (
    <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-20 rounded-xl" />
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { data: jobs, isLoading } = useJobs()

  const stats = useMemo(() => {
    if (!jobs) return { total: 0, active: 0, offers: 0, rejected: 0 }
    const inactive = new Set(['REJECTED', 'WITHDRAWN', 'OFFER'])
    return {
      total: jobs.length,
      active: jobs.filter((j: Job) => !inactive.has(j.status)).length,
      offers: jobs.filter((j: Job) => j.status === 'OFFER').length,
      rejected: jobs.filter((j: Job) => j.status === 'REJECTED').length,
    }
  }, [jobs])

  const recentJobs = useMemo(() => {
    if (!jobs) return []
    return [...jobs]
      .sort((a, b) => new Date(b.dateApplied).getTime() - new Date(a.dateApplied).getTime())
      .slice(0, 5)
  }, [jobs])

  const hasJobs = !!jobs && jobs.length > 0

  return (
    <AppShell>
      <PageHeader title="Dashboard" description="Your job search overview" />
      <div className="px-4 sm:px-6 py-6 space-y-6">
        {isLoading ? (
          <>
            <StatsSkeleton />
            <JobList isLoading />
          </>
        ) : hasJobs ? (
          <>
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total Applications" value={stats.total} />
              <StatCard label="Active" value={stats.active} />
              <StatCard label="Offers" value={stats.offers} />
              <StatCard label="Rejected" value={stats.rejected} />
            </div>

            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-medium text-foreground">Recent Applications</h2>
                <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/applications" />}>
                  View all
                </Button>
              </div>
              <JobList jobs={recentJobs} />
            </section>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Card className="max-w-sm w-full">
              <CardHeader className="items-center">
                <CardTitle className="text-lg">Track your job search</CardTitle>
              </CardHeader>
              <CardContent className="text-center space-y-4">
                <p className="text-sm text-muted-foreground">
                  Add your first application to start tracking interviews, questions, and progress.
                </p>
                <Button nativeButton={false} render={<Link href="/applications/new" />}>
                  Add Your First Application
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppShell>
  )
}
