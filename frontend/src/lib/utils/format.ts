import type { JobStatus } from '@/lib/types/job'

export const STATUS_LABELS: Record<JobStatus, string> = {
  APPLIED: 'Applied',
  PHONE_SCREEN: 'Phone Screen',
  ROUND_1: 'Round 1',
  ROUND_2: 'Round 2',
  ROUND_3: 'Round 3',
  FINAL_ROUND: 'Final Round',
  OFFER: 'Offer',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
}

export const STATUS_COLORS: Record<JobStatus, string> = {
  APPLIED: 'bg-blue-100 text-blue-800',
  PHONE_SCREEN: 'bg-purple-100 text-purple-800',
  ROUND_1: 'bg-yellow-100 text-yellow-800',
  ROUND_2: 'bg-orange-100 text-orange-800',
  ROUND_3: 'bg-amber-100 text-amber-800',
  FINAL_ROUND: 'bg-indigo-100 text-indigo-800',
  OFFER: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  WITHDRAWN: 'bg-gray-100 text-gray-800',
}

export function formatStatus(status: JobStatus): string {
  return STATUS_LABELS[status] ?? status
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
}
