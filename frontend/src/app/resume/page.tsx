'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useResumes, useUploadResume, useDeleteResume } from '@/lib/hooks/useResume'
import { useJobs } from '@/lib/hooks/useJobs'
import { Upload, FileText, Trash2, ExternalLink, CheckCircle } from 'lucide-react'

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function ResumePage() {
  const { data: resumes, isLoading: resumesLoading } = useResumes()
  const { data: jobs } = useJobs()
  const uploadMutation = useUploadResume()
  const deleteMutation = useDeleteResume()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const jobMap = Object.fromEntries((jobs ?? []).map(j => [j.id, j]))

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError(null)
    const form = new FormData()
    form.append('file', file)
    uploadMutation.mutate(form, {
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Upload failed'
        setUploadError(msg)
      },
    })
    // reset input so same file can be re-uploaded
    e.target.value = ''
  }

  const originalResumes = resumes?.filter(r => !r.isTuned) ?? []
  const tunedResumes = resumes?.filter(r => r.isTuned) ?? []

  return (
    <AppShell>
      <PageHeader
        title="Resumes"
        description="Upload and manage your resumes"
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx"
              className="hidden"
              aria-label="Upload resume file"
              onChange={handleFileChange}
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadMutation.isPending}
            >
              <Upload className="h-4 w-4" />
              {uploadMutation.isPending ? 'Uploading...' : 'Upload Resume'}
            </Button>
          </>
        }
      />

      <div className="px-4 sm:px-6 py-6 space-y-8">
        {/* Upload error */}
        {uploadError && (
          <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-4 py-3">
            {uploadError}
          </div>
        )}

        {/* Upload success */}
        {uploadMutation.isSuccess && (
          <div className="text-sm text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md px-4 py-3">
            Resume uploaded successfully.
          </div>
        )}

        {/* Loading */}
        {resumesLoading && (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!resumesLoading && (!resumes || resumes.length === 0) && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Card className="max-w-sm w-full">
              <CardHeader className="items-center">
                <FileText className="h-10 w-10 text-muted-foreground mb-2" />
                <CardTitle className="text-lg">No resumes yet</CardTitle>
              </CardHeader>
              <CardContent className="text-center space-y-4">
                <p className="text-sm text-muted-foreground">
                  Upload a resume to get started. You can then tune it against a specific job description from any application.
                </p>
                <Button onClick={() => fileInputRef.current?.click()}>
                  <Upload className="h-4 w-4" />
                  Upload Your First Resume
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Original resumes */}
        {originalResumes.length > 0 && (
          <section>
            <h2 className="text-sm font-medium text-foreground mb-3">Your Resumes</h2>
            <div className="space-y-3">
              {originalResumes.map(resume => (
                <Card key={resume.id}>
                  <CardContent className="flex items-center justify-between gap-4 py-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {resume.originalFilename}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Uploaded {formatDate(resume.createdAt)}
                          {resume.fileType && (
                            <span className="ml-2 uppercase font-mono">{resume.fileType}</span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {/* Link to an application to tune */}
                      {jobs && jobs.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={<Link href={`/applications/${jobs[0].id}`} />}
                          title="Open an application to tune this resume with its JD"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Tune with JD
                        </Button>
                      )}
                      {/* Delete */}
                      {confirmDelete === resume.id ? (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              deleteMutation.mutate(
                                { id: resume.id, applicationId: resume.applicationId ?? '' },
                                { onSuccess: () => setConfirmDelete(null) }
                              )
                            }}
                            disabled={deleteMutation.isPending}
                          >
                            Confirm
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDelete(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setConfirmDelete(resume.id)}
                          aria-label="Delete resume"
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* Tuned resumes */}
        {tunedResumes.length > 0 && (
          <section>
            <h2 className="text-sm font-medium text-foreground mb-3">Tuned Resumes</h2>
            <div className="space-y-3">
              {tunedResumes.map(resume => {
                const job = resume.applicationId ? jobMap[resume.applicationId] : null
                return (
                  <Card key={resume.id}>
                    <CardContent className="flex items-center justify-between gap-4 py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-foreground truncate">
                              {resume.originalFilename}
                            </p>
                            <Badge variant="secondary" className="text-xs shrink-0">Tuned</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {job ? (
                              <>For <span className="font-medium">{job.company}</span> — {job.role}</>
                            ) : (
                              'Tuned resume'
                            )}{' '}
                            · {formatDate(resume.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {job && (
                          <Button
                            variant="ghost"
                            size="sm"
                            nativeButton={false}
                            render={<Link href={`/applications/${job.id}`} />}
                          >
                            <ExternalLink className="h-3 w-3" />
                            View
                          </Button>
                        )}
                        {confirmDelete === resume.id ? (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                deleteMutation.mutate(
                                  { id: resume.id, applicationId: resume.applicationId ?? '' },
                                  { onSuccess: () => setConfirmDelete(null) }
                                )
                              }}
                              disabled={deleteMutation.isPending}
                            >
                              Confirm
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(null)}>
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => setConfirmDelete(resume.id)}
                            aria-label="Delete resume"
                          >
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>
        )}

        {/* How it works hint */}
        {!resumesLoading && resumes && resumes.length > 0 && (
          <p className="text-xs text-muted-foreground">
            To tune a resume against a job description, open an{' '}
            <Link href="/applications" className="underline underline-offset-2">application</Link>{' '}
            and go to the Resume tab.
          </p>
        )}
      </div>
    </AppShell>
  )
}
