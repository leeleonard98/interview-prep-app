import { request } from './client'
import type {
  Question,
  CreateQuestionPayload,
  GenerateQuestionsPayload,
  GradeAnswerResponse,
} from '@/lib/types/question'

export interface ListQuestionsParams {
  company?: string
  category?: string
  difficulty?: string
  applicationId?: string
}

export const listQuestions = (params?: ListQuestionsParams): Promise<Question[]> => {
  const qs = new URLSearchParams()
  if (params?.company) qs.set('company', params.company)
  if (params?.category) qs.set('category', params.category)
  if (params?.difficulty) qs.set('difficulty', params.difficulty)
  if (params?.applicationId) qs.set('applicationId', params.applicationId)
  const query = qs.toString()
  return request<Question[]>(`/api/v1/questions${query ? `?${query}` : ''}`)
}

export const getQuestion = (id: string): Promise<Question> =>
  request<Question>(`/api/v1/questions/${id}`)

export const createQuestion = (payload: CreateQuestionPayload): Promise<Question> =>
  request<Question>('/api/v1/questions', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const updateQuestion = (
  id: string,
  payload: Partial<CreateQuestionPayload>
): Promise<Question> =>
  request<Question>(`/api/v1/questions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const deleteQuestion = (id: string): Promise<void> =>
  request<void>(`/api/v1/questions/${id}`, { method: 'DELETE' })

export const generateQuestions = (
  payload: GenerateQuestionsPayload
): Promise<Question[]> =>
  request<Question[]>('/api/v1/questions/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const getPracticeSet = (params: {
  count?: number
  category?: string
  difficulty?: string
}): Promise<Question[]> => {
  const qs = new URLSearchParams()
  if (params.count) qs.set('count', String(params.count))
  if (params.category) qs.set('category', params.category)
  if (params.difficulty) qs.set('difficulty', params.difficulty)
  return request<Question[]>(`/api/v1/questions/practice?${qs}`)
}

export const getRandomQuestions = (params: {
  count: number
  companyName?: string
}): Promise<Question[]> => {
  const qs = new URLSearchParams()
  qs.set('count', String(params.count))
  if (params.companyName) qs.set('companyName', params.companyName)
  return request<Question[]>(`/api/v1/questions/random?${qs}`)
}

export const gradeAnswer = (
  questionId: string,
  answer: string
): Promise<GradeAnswerResponse> =>
  request<GradeAnswerResponse>(`/api/v1/questions/${questionId}/grade`, {
    method: 'POST',
    body: JSON.stringify({ answer }),
  })
