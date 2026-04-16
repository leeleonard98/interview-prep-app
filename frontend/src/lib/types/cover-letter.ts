export interface CoverLetter {
  id: string
  applicationId: string
  content: string
  version: string
  createdAt: string
}

export interface GenerateCoverLetterPayload {
  additionalContext?: string
  tone?: string
  forceFresh?: boolean
  resumeId?: number | null
}
