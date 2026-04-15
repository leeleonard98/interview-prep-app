import { Badge } from '@/components/ui/badge'
import { STATUS_LABELS, STATUS_COLORS } from '@/lib/utils/format'
import type { JobStatus } from '@/lib/types/job'

interface JobStatusBadgeProps {
  status: JobStatus
  className?: string
}

export default function JobStatusBadge({ status, className }: JobStatusBadgeProps) {
  return (
    <Badge variant="secondary" className={`${STATUS_COLORS[status]} ${className ?? ''}`}>
      {STATUS_LABELS[status]}
    </Badge>
  )
}
