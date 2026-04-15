import { request } from './client'
import type { Resume, TuneResumeResult } from '@/lib/types/resume'

export const listResumes = (applicationId?: string): Promise<Resume[]> => {
  const qs = applicationId ? `?applicationId=${applicationId}` : ''
  return request<Resume[]>(`/api/v1/resumes${qs}`)
}

export const getResume = (id: string): Promise<Resume> =>
  request<Resume>(`/api/v1/resumes/${id}`)

export const uploadResume = (formData: FormData): Promise<Resume> =>
  request<Resume>('/api/v1/resumes/upload', {
    method: 'POST',
    body: formData,
  })

export const tuneResume = (
  resumeId: string,
  applicationId: string,
  additionalNotes?: string
): Promise<TuneResumeResult> =>
  request<TuneResumeResult>(`/api/v1/resumes/${resumeId}/tune`, {
    method: 'POST',
    body: JSON.stringify({ applicationId, additionalNotes }),
  })

export const deleteResume = (id: string): Promise<void> =>
  request<void>(`/api/v1/resumes/${id}`, { method: 'DELETE' })
