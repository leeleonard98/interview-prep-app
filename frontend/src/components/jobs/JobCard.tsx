import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import JobStatusBadge from './JobStatusBadge'
import { formatDate } from '@/lib/utils/format'
import type { Job } from '@/lib/types/job'

interface JobCardProps {
  job: Job
}

export default function JobCard({ job }: JobCardProps) {
  return (
    <Link href={`/applications/${job.id}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl">
      <Card className="transition-shadow hover:shadow-md cursor-pointer h-full">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="truncate">{job.company}</CardTitle>
              <CardDescription className="truncate">{job.role}</CardDescription>
            </div>
            <JobStatusBadge status={job.status} />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Applied {formatDate(job.dateApplied)}
          </p>
          {job.notes && (
            <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">
              {job.notes}
            </p>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
