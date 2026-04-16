'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import JobForm from '@/components/jobs/JobForm'
import type { Job } from '@/lib/types/job'

export default function NewApplicationPage() {
  const router = useRouter()

  function handleSuccess(job: Job) {
    router.push(`/applications/${job.id}`)
  }

  return (
    <AppShell>
      <PageHeader
        title="New Application"
        description="Add a job application"
        actions={
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/applications" />}>
            Back
          </Button>
        }
      />
      <div className="px-4 sm:px-6 py-6">
        <JobForm onSuccess={handleSuccess} />
      </div>
    </AppShell>
  )
}
