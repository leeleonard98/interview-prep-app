'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import JobStatusBadge from '@/components/jobs/JobStatusBadge'
import JobForm from '@/components/jobs/JobForm'
import QuestionList from '@/components/questions/QuestionList'
import QuestionForm from '@/components/questions/QuestionForm'
import { useJob, useUpdateJob } from '@/lib/hooks/useJobs'
import { useQuestions } from '@/lib/hooks/useQuestions'
import { useCoverLetters, useGenerateCoverLetter, useDeleteCoverLetter } from '@/lib/hooks/useCoverLetter'
import { useResumes, useUploadResume, useTuneResume, useDeleteResume } from '@/lib/hooks/useResume'
import { formatDate } from '@/lib/utils/format'
import type { CoverLetter } from '@/lib/types/cover-letter'
import type { Resume, TuneResumeResult } from '@/lib/types/resume'
import { LoaderIcon, TrashIcon, FileTextIcon, SparklesIcon, UploadIcon, CheckCircleIcon, DownloadIcon } from 'lucide-react'

/* ------------------------------------------------------------------ */
/*  Cover Letters Tab                                                  */
/* ------------------------------------------------------------------ */

const TONE_OPTIONS = [
  { value: '', label: 'Default' },
  { value: 'Professional', label: 'Professional' },
  { value: 'Conversational', label: 'Conversational' },
  { value: 'Enthusiastic', label: 'Enthusiastic' },
]

function CoverLetterCard({
  coverLetter,
  isExpanded,
  onToggle,
  onDelete,
  isDeleting,
}: {
  coverLetter: CoverLetter
  isExpanded: boolean
  onToggle: () => void
  onDelete: () => void
  isDeleting: boolean
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            className="text-left flex-1"
            onClick={onToggle}
            aria-expanded={isExpanded}
            aria-controls={`cover-letter-content-${coverLetter.id}`}
          >
            <div className="flex items-center gap-2">
              <Badge variant="outline">v{coverLetter.version}</Badge>
              <span className="text-xs text-muted-foreground">
                {formatDate(coverLetter.createdAt)}
              </span>
            </div>
            {!isExpanded && (
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {coverLetter.content.slice(0, 200)}
                {coverLetter.content.length > 200 ? '...' : ''}
              </p>
            )}
          </button>
          <div className="shrink-0">
            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <Button
                  variant="destructive"
                  size="xs"
                  onClick={() => {
                    onDelete()
                    setConfirmDelete(false)
                  }}
                  disabled={isDeleting}
                >
                  {isDeleting ? <LoaderIcon className="size-3 animate-spin" /> : 'Confirm'}
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete cover letter"
              >
                <TrashIcon className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      {isExpanded && (
        <CardContent>
          <div id={`cover-letter-content-${coverLetter.id}`} className="rounded-md bg-muted/50 p-3 max-h-96 overflow-y-auto">
            <pre className="text-sm whitespace-pre-wrap font-sans text-foreground">
              {coverLetter.content}
            </pre>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

function CoverLettersTab({ applicationId }: { applicationId: string }) {
  const { data: coverLetters, isLoading, error } = useCoverLetters(applicationId)
  const { data: resumes } = useResumes(applicationId)
  const generateMutation = useGenerateCoverLetter()
  const deleteMutation = useDeleteCoverLetter()

  const [tone, setTone] = useState('')
  const [additionalContext, setAdditionalContext] = useState('')
  const [selectedResumeId, setSelectedResumeId] = useState<string>('')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const handleGenerate = () => {
    generateMutation.mutate(
      {
        applicationId,
        payload: {
          tone: tone || undefined,
          additionalContext: additionalContext.trim() || undefined,
          resumeId: selectedResumeId ? Number(selectedResumeId) : null,
        },
      },
      {
        onSuccess: () => {
          setAdditionalContext('')
        },
      }
    )
  }

  if (isLoading) {
    return (
      <div className="py-4 space-y-3">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-4">
        <p className="text-sm text-destructive">Failed to load cover letters.</p>
      </div>
    )
  }

  const letters = coverLetters ?? []

  return (
    <div className="space-y-6 py-4">
      {/* Generate form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-1.5">
            <SparklesIcon className="size-4" />
            Generate Cover Letter
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="space-y-1 sm:w-40">
              <label htmlFor="tone" className="text-xs text-muted-foreground">Tone</label>
              <Select value={tone} onValueChange={(val) => setTone(val ?? '')}>
                <SelectTrigger id="tone" className="w-full">
                  <SelectValue placeholder="Default" />
                </SelectTrigger>
                <SelectContent>
                  {TONE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {resumes && resumes.length > 0 && (
              <div className="space-y-1 sm:w-56">
                <label htmlFor="resume-select" className="text-xs text-muted-foreground">Resume</label>
                <select
                  id="resume-select"
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">No resume</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.originalFilename}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div className="space-y-1">
            <label htmlFor="additional-context" className="text-xs text-muted-foreground">
              Additional context ({additionalContext.length}/500)
            </label>
            <Textarea
              id="additional-context"
              placeholder="Any specific points to emphasize..."
              value={additionalContext}
              onChange={(e) =>
                setAdditionalContext(e.target.value.slice(0, 500))
              }
              rows={3}
            />
          </div>
          <Button
            size="sm"
            onClick={handleGenerate}
            disabled={generateMutation.isPending}
          >
            {generateMutation.isPending ? (
              <>
                <LoaderIcon className="size-3.5 animate-spin" />
                Generating...
              </>
            ) : (
              'Generate'
            )}
          </Button>
          {generateMutation.isError && (
            <p className="text-xs text-destructive">
              Generation failed. Please try again.
            </p>
          )}
        </CardContent>
      </Card>

      {/* List */}
      {letters.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center">
          <FileTextIcon className="mx-auto size-8 text-muted-foreground/50" />
          <p className="mt-2 text-sm text-muted-foreground">
            No cover letters yet. Generate one above.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {letters.map((cl) => (
            <CoverLetterCard
              key={cl.id}
              coverLetter={cl}
              isExpanded={expandedId === cl.id}
              onToggle={() =>
                setExpandedId((prev) => (prev === cl.id ? null : cl.id))
              }
              onDelete={() => deleteMutation.mutate({ id: cl.id, applicationId })}
              isDeleting={deleteMutation.isPending && deleteMutation.variables?.id === cl.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Resume Diff View                                                   */
/* ------------------------------------------------------------------ */

function ResumeDiffView({ result }: { result: TuneResumeResult }) {
  return (
    <div className="space-y-4">
      {/* Alignment score */}
      {(result.overallAlignmentScore ?? 0) > 0 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">JD Alignment Score</span>
            <span className="font-medium text-foreground">
              {result.overallAlignmentScore}/100
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-foreground transition-all duration-500"
              style={{ width: `${result.overallAlignmentScore}%` }}
            />
          </div>
        </div>
      )}

      {/* Download */}
      {result.tunedResumeText && (
        <div className="rounded-md bg-muted/40 px-3 py-2">
          <p className="text-xs text-muted-foreground">Use the <strong>Download .docx</strong> button above to save the full tuned resume.</p>
        </div>
      )}

      {/* Professional summary */}
      {result.professionalSummary && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Professional Summary
          </p>
          <p className="text-sm text-foreground">
            {result.professionalSummary}
          </p>
        </div>
      )}

      {/* Changes */}
      {(result.changesLog?.length ?? 0) > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Suggested Changes
          </p>
          {result.changesLog?.map((change, i) => (
            <div
              key={i}
              className="rounded-md border border-border p-3 space-y-1.5"
            >
              <p className="text-xs font-medium text-foreground">
                {change.section}
              </p>
              <div className="rounded bg-destructive/5 px-2 py-1">
                <p className="text-sm line-through text-muted-foreground">
                  {change.original}
                </p>
              </div>
              <div className="rounded bg-green-100/50 dark:bg-green-900/20 px-2 py-1">
                <p className="text-sm text-foreground">{change.revised}</p>
              </div>
              <p className="text-xs text-muted-foreground italic">
                {change.reason}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Missing skills */}
      {(result.missingSkills?.length ?? 0) > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Missing Skills
          </p>
          <div className="flex flex-wrap gap-1">
            {result.missingSkills?.map((skill) => (
              <Badge key={skill} variant="outline">
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* ATS keywords */}
      {(result.atsKeywordsAdded?.length ?? 0) > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            ATS Keywords Added
          </p>
          <div className="flex flex-wrap gap-1">
            {result.atsKeywordsAdded?.map((kw) => (
              <Badge key={kw} variant="secondary">
                {kw}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Resume Tab                                                         */
/* ------------------------------------------------------------------ */

function ResumeCard({
  resume,
  applicationId,
  onDelete,
  isDeleting,
}: {
  resume: Resume
  applicationId: string
  onDelete: () => void
  isDeleting: boolean
}) {
  const tuneMutation = useTuneResume()
  const [tuneResult, setTuneResult] = useState<TuneResumeResult | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function handleDownloadDocx(text: string) {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx')
    const lines = text.split('\n')
    const children = lines.map((line) => {
      const trimmed = line.trim()
      const isHeader =
        (trimmed === trimmed.toUpperCase() && trimmed.length > 2 && !/^\d/.test(trimmed)) ||
        (trimmed.endsWith(':') && trimmed.length < 40 && !trimmed.startsWith('•'))
      const isBullet = trimmed.startsWith('•') || trimmed.startsWith('-')
      if (isHeader && trimmed.length > 0) {
        return new Paragraph({ text: trimmed, heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 60 } })
      }
      if (isBullet) {
        return new Paragraph({ children: [new TextRun({ text: trimmed.replace(/^[•\-]\s*/, ''), size: 20 })], bullet: { level: 0 }, spacing: { after: 40 } })
      }
      if (trimmed.length === 0) return new Paragraph({ text: '', spacing: { after: 40 } })
      return new Paragraph({ children: [new TextRun({ text: trimmed, size: 20 })], spacing: { after: 40 } })
    })
    const doc = new Document({ sections: [{ properties: {}, children }] })
    const blob = await Packer.toBlob(doc)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'tuned_resume.docx'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleTune = () => {
    tuneMutation.mutate(
      { resumeId: resume.id, applicationId },
      { onSuccess: (data) => setTuneResult(data) }
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground truncate">
              {resume.originalFilename}
            </span>
            {resume.isTuned && (
              <Badge variant="secondary" className="shrink-0">
                <CheckCircleIcon className="size-3" />
                Tuned
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {/* Download for already-tuned or just-tuned resumes */}
            {(resume.tunedContent || tuneResult?.tunedResumeText) && (
              <Button
                variant="outline"
                size="xs"
                nativeButton
                onClick={() => handleDownloadDocx(tuneResult?.tunedResumeText ?? resume.tunedContent ?? '')}
              >
                <DownloadIcon className="size-3" />
                Download .docx
              </Button>
            )}
            {!resume.isTuned && !tuneResult && (
              <Button
                variant="outline"
                size="xs"
                onClick={handleTune}
                disabled={tuneMutation.isPending}
              >
                {tuneMutation.isPending ? (
                  <>
                    <LoaderIcon className="size-3 animate-spin" />
                    Tuning...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="size-3" />
                    Tune with JD
                  </>
                )}
              </Button>
            )}
            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <Button
                  variant="destructive"
                  size="xs"
                  onClick={() => {
                    onDelete()
                    setConfirmDelete(false)
                  }}
                  disabled={isDeleting}
                >
                  {isDeleting ? <LoaderIcon className="size-3 animate-spin" /> : 'Confirm'}
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete resume"
              >
                <TrashIcon className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      {tuneMutation.isPending && (
        <CardContent>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderIcon className="size-4 animate-spin" />
            AI is analyzing your resume...
          </div>
        </CardContent>
      )}

      {tuneMutation.isError && (
        <CardContent>
          <p className="text-sm text-destructive">
            Tuning failed. Please try again.
          </p>
        </CardContent>
      )}

      {tuneResult && (
        <CardContent>
          <ResumeDiffView result={tuneResult} />
        </CardContent>
      )}
    </Card>
  )
}

function ResumeTab({ applicationId }: { applicationId: string }) {
  const { data: resumes, isLoading, error } = useResumes(applicationId)
  const uploadMutation = useUploadResume()
  const deleteMutation = useDeleteResume()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    formData.append('applicationId', applicationId)
    uploadMutation.mutate(formData, {
      onSuccess: () => {
        if (fileInputRef.current) fileInputRef.current.value = ''
      },
    })
  }

  if (isLoading) {
    return (
      <div className="py-4 space-y-3">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-4">
        <p className="text-sm text-destructive">Failed to load resumes.</p>
      </div>
    )
  }

  const resumeList = resumes ?? []

  return (
    <div className="space-y-6 py-4">
      {/* Upload */}
      <div className="rounded-lg border border-dashed border-border p-4 text-center space-y-2">
        <UploadIcon className="mx-auto size-6 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">
          Upload a resume (PDF or DOCX)
        </p>
        <div className="flex items-center justify-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx"
            onChange={handleUpload}
            className="hidden"
            id="resume-upload"
            aria-label="Upload resume file"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadMutation.isPending}
          >
            {uploadMutation.isPending ? (
              <>
                <LoaderIcon className="size-3.5 animate-spin" />
                Uploading...
              </>
            ) : (
              'Choose File'
            )}
          </Button>
        </div>
        {uploadMutation.isError && (
          <p className="text-xs text-destructive">Upload failed. Try again.</p>
        )}
      </div>

      {/* List */}
      {resumeList.length === 0 ? (
        <div className="text-center py-4">
          <p className="text-sm text-muted-foreground">
            No resumes uploaded yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {resumeList.map((resume) => (
            <ResumeCard
              key={resume.id}
              resume={resume}
              applicationId={applicationId}
              onDelete={() => deleteMutation.mutate({ id: resume.id, applicationId })}
              isDeleting={deleteMutation.isPending && deleteMutation.variables?.id === resume.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Application Detail Page                                            */
/* ------------------------------------------------------------------ */

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: job, isLoading, error } = useJob(id)
  const updateJob = useUpdateJob(id)
  const { data: questions, isLoading: questionsLoading } = useQuestions(
    job ? { company: job.company } : undefined
  )

  const [isEditing, setIsEditing] = useState(false)
  const [showQuestionForm, setShowQuestionForm] = useState(false)
  const [notes, setNotes] = useState('')
  const [notesSaved, setNotesSaved] = useState(true)

  // Sync notes with job data
  useEffect(() => {
    if (job?.notes !== undefined) {
      setNotes(job.notes ?? '')
    }
  }, [job?.notes])

  // Keep a ref to the current job to avoid stale closure in auto-save
  const jobRef = useRef(job)
  useEffect(() => { jobRef.current = job }, [job])

  // Debounced auto-save for notes
  useEffect(() => {
    const currentJob = jobRef.current
    if (!currentJob || notes === (currentJob.notes ?? '')) return
    setNotesSaved(false)
    const timer = setTimeout(() => {
      updateJob.mutate({ notes }, {
        onSuccess: () => setNotesSaved(true),
      })
    }, 2000)
    return () => clearTimeout(timer)
  }, [notes, updateJob])

  const handleEditSuccess = useCallback(() => {
    setIsEditing(false)
  }, [])

  const companyQuestions = questions ?? []

  if (isLoading) {
    return (
      <AppShell>
        <div className="px-4 sm:px-6 py-4 border-b border-border bg-card space-y-2">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="px-4 sm:px-6 py-6 space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </AppShell>
    )
  }

  if (error || !job) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-sm text-muted-foreground mb-4">Application not found</p>
          <Button variant="outline" nativeButton={false} render={<Link href="/applications" />}>
            Back to Applications
          </Button>
        </div>
      </AppShell>
    )
  }

  if (isEditing) {
    return (
      <AppShell>
        <PageHeader
          title="Edit Application"
          actions={
            <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
          }
        />
        <div className="px-4 sm:px-6 py-6">
          <JobForm initialData={job} onSuccess={handleEditSuccess} />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <PageHeader
        title={`${job.company} — ${job.role}`}
        actions={
          <div className="flex items-center gap-2">
            <JobStatusBadge status={job.status} />
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              Edit
            </Button>
          </div>
        }
      />
      <div className="px-4 sm:px-6 py-6">
        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="questions">Questions</TabsTrigger>
            <TabsTrigger value="cover-letters">Cover Letters</TabsTrigger>
            <TabsTrigger value="resume">Resume</TabsTrigger>
            <TabsTrigger value="notes">Notes</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="space-y-5 py-4">
              <div className="grid gap-4 sm:grid-cols-2 max-w-lg">
                <div>
                  <p className="text-xs text-muted-foreground">Status</p>
                  <p className="text-sm font-medium mt-0.5">{job.status.replace(/_/g, ' ')}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Date Applied</p>
                  <p className="text-sm font-medium mt-0.5">{formatDate(job.dateApplied)}</p>
                </div>
              </div>
              {job.jobDescription && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1.5">Job Description</p>
                  <div className="rounded-md bg-muted/50 p-3 text-sm whitespace-pre-wrap max-h-80 overflow-y-auto">
                    {job.jobDescription}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="questions">
            <div className="space-y-4 py-4">
              <QuestionList
                questions={companyQuestions}
                isLoading={questionsLoading}
                emptyMessage={`No questions for ${job.company} yet`}
              />
              <div className="flex items-center gap-4">
                {!showQuestionForm ? (
                  <button
                    type="button"
                    onClick={() => setShowQuestionForm(true)}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    + Add Question
                  </button>
                ) : (
                  <div className="border rounded-lg p-4 w-full">
                    <QuestionForm
                      company={job.company}
                      applicationId={job.id}
                      onSuccess={() => setShowQuestionForm(false)}
                    />
                  </div>
                )}
              </div>
              {companyQuestions.length > 0 && (
                <Button variant="outline" size="sm" nativeButton={false} render={<Link href={`/practice?company=${encodeURIComponent(job.company)}`} />}>
                  Practice Questions
                </Button>
              )}
            </div>
          </TabsContent>

          <TabsContent value="cover-letters">
            <CoverLettersTab applicationId={id} />
          </TabsContent>

          <TabsContent value="resume">
            <ResumeTab applicationId={id} />
          </TabsContent>

          <TabsContent value="notes">
            <div className="py-4 space-y-2 max-w-lg">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write your notes here... They auto-save."
                rows={10}
              />
              <p className="text-xs text-muted-foreground">
                {notesSaved ? 'Saved' : 'Saving...'}
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  )
}
