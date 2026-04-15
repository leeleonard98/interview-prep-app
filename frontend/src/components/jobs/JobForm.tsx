'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useCreateJob, useUpdateJob } from '@/lib/hooks/useJobs'
import { STATUS_LABELS } from '@/lib/utils/format'
import type { Job, JobStatus, CreateJobPayload } from '@/lib/types/job'

interface JobFormProps {
  initialData?: Job
  onSuccess?: (job: Job) => void
}

const ALL_STATUSES: JobStatus[] = [
  'APPLIED', 'PHONE_SCREEN', 'ROUND_1', 'ROUND_2', 'ROUND_3',
  'FINAL_ROUND', 'OFFER', 'REJECTED', 'WITHDRAWN',
]

function todayISO() {
  return new Date().toISOString().split('T')[0]
}

export default function JobForm({ initialData, onSuccess }: JobFormProps) {
  const router = useRouter()
  const createJob = useCreateJob()
  const updateJob = useUpdateJob(initialData?.id ?? '')

  const [company, setCompany] = useState(initialData?.company ?? '')
  const [role, setRole] = useState(initialData?.role ?? '')
  const [status, setStatus] = useState<JobStatus>(initialData?.status ?? 'APPLIED')
  const [dateApplied, setDateApplied] = useState(
    initialData?.dateApplied ? initialData.dateApplied.split('T')[0] : todayISO()
  )
  const [jobDescription, setJobDescription] = useState(initialData?.jobDescription ?? '')
  const [notes, setNotes] = useState(initialData?.notes ?? '')
  const [showJD, setShowJD] = useState(!!initialData?.jobDescription)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isEditing = !!initialData
  const mutation = isEditing ? updateJob : createJob
  const isPending = mutation.isPending

  function validate(): boolean {
    const next: Record<string, string> = {}
    if (!company.trim()) next.company = 'Company name is required'
    if (!role.trim()) next.role = 'Role title is required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!validate()) return

    const payload: CreateJobPayload = {
      company: company.trim(),
      role: role.trim(),
      status,
      dateApplied: new Date(dateApplied).toISOString(),
      ...(jobDescription.trim() && { jobDescription: jobDescription.trim() }),
      ...(notes.trim() && { notes: notes.trim() }),
    }

    try {
      const result = await mutation.mutateAsync(payload)
      if (onSuccess) {
        onSuccess(result)
      } else {
        router.push(`/applications/${result.id}`)
      }
    } catch {
      setErrors({ form: 'Something went wrong. Please try again.' })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-lg">
      {errors.form && (
        <p className="text-sm text-destructive">{errors.form}</p>
      )}

      {/* Company */}
      <div className="space-y-1.5">
        <label htmlFor="company" className="text-sm font-medium text-foreground">
          Company *
        </label>
        <Input
          id="company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="e.g. Acme Corp"
          aria-invalid={!!errors.company}
        />
        {errors.company && <p className="text-xs text-destructive">{errors.company}</p>}
      </div>

      {/* Role */}
      <div className="space-y-1.5">
        <label htmlFor="role" className="text-sm font-medium text-foreground">
          Role *
        </label>
        <Input
          id="role"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="e.g. Senior Frontend Engineer"
          aria-invalid={!!errors.role}
        />
        {errors.role && <p className="text-xs text-destructive">{errors.role}</p>}
      </div>

      {/* Status */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-foreground">Status</label>
        <Select value={status} onValueChange={(val) => setStatus(val as JobStatus)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ALL_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Date Applied */}
      <div className="space-y-1.5">
        <label htmlFor="dateApplied" className="text-sm font-medium text-foreground">
          Date Applied
        </label>
        <Input
          id="dateApplied"
          type="date"
          value={dateApplied}
          onChange={(e) => setDateApplied(e.target.value)}
        />
      </div>

      {/* Job Description (collapsible) */}
      <div className="space-y-1.5">
        {!showJD ? (
          <button
            type="button"
            onClick={() => setShowJD(true)}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            + Add Job Description (optional)
          </button>
        ) : (
          <>
            <label htmlFor="jobDescription" className="text-sm font-medium text-foreground">
              Job Description
            </label>
            <Textarea
              id="jobDescription"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the job description here..."
              rows={6}
            />
          </>
        )}
      </div>

      {/* Notes */}
      <div className="space-y-1.5">
        <label htmlFor="notes" className="text-sm font-medium text-foreground">
          Notes
        </label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any notes about this application..."
          rows={3}
        />
      </div>

      {/* Submit */}
      <Button type="submit" disabled={isPending}>
        {isPending
          ? (isEditing ? 'Saving...' : 'Creating...')
          : (isEditing ? 'Save Changes' : 'Create Application')}
      </Button>
    </form>
  )
}
