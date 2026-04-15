export interface Resume {
  id: string
  userId: string
  applicationId?: string
  originalFilename: string
  fileType: 'pdf' | 'docx'
  parsedContent?: string
  tunedContent?: string
  isTuned: boolean
  createdAt: string
}

export interface ResumeChange {
  section: string
  original: string
  revised: string
  reason: string
}

export interface TuneResumeResult {
  tunedResumeText: string
  professionalSummary: string
  changesLog: ResumeChange[]
  missingSkills: string[]
  atsKeywordsAdded: string[]
  overallAlignmentScore: number
}
