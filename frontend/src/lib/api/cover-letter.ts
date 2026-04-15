import { request } from './client'
import type { CoverLetter, GenerateCoverLetterPayload } from '@/lib/types/cover-letter'

export const listCoverLetters = (applicationId?: string): Promise<CoverLetter[]> => {
  const qs = applicationId ? `?applicationId=${applicationId}` : ''
  return request<CoverLetter[]>(`/api/v1/cover-letters${qs}`)
}

export const getCoverLetter = (id: string): Promise<CoverLetter> =>
  request<CoverLetter>(`/api/v1/cover-letters/${id}`)

export const generateCoverLetter = (
  applicationId: string,
  payload: GenerateCoverLetterPayload
): Promise<CoverLetter> =>
  request<CoverLetter>(`/api/v1/applications/${applicationId}/cover-letters/generate`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const deleteCoverLetter = (id: string): Promise<void> =>
  request<void>(`/api/v1/cover-letters/${id}`, { method: 'DELETE' })
