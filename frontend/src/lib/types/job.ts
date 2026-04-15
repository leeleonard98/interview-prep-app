export type JobStatus =
  | 'APPLIED' | 'PHONE_SCREEN' | 'ROUND_1' | 'ROUND_2' | 'ROUND_3'
  | 'FINAL_ROUND' | 'OFFER' | 'REJECTED' | 'WITHDRAWN'

export interface Job {
  id: string
  userId: string
  company: string
  role: string
  status: JobStatus
  roundsReached: number | null
  dateApplied: string
  notes?: string
  jobDescription?: string
  createdAt: string
  updatedAt: string
}

export interface CreateJobPayload {
  company: string
  role: string
  status: JobStatus
  dateApplied: string
  notes?: string
  jobDescription?: string
}

export interface UpdateJobPayload extends Partial<CreateJobPayload> {
  roundsReached?: number
}
