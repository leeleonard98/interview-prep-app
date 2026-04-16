import { request } from './client'
import type {
  CodingProblem,
  CreateCodingProblemPayload,
  CodeRunRequest,
  CodeRunResponse,
  CodeReviewRequest,
  CodeReviewResponse,
  CodeHintRequest,
  CodeHintResponse,
} from '../types/coding'

export interface ListCodingProblemsParams {
  difficulty?: string
  tag?: string
}

export const listCodingProblems = (params?: ListCodingProblemsParams): Promise<CodingProblem[]> => {
  const qs = new URLSearchParams()
  if (params?.difficulty) qs.set('difficulty', params.difficulty)
  if (params?.tag) qs.set('tag', params.tag)
  const query = qs.toString()
  return request<CodingProblem[]>(`/api/v1/coding/problems${query ? `?${query}` : ''}`)
}

export const getCodingProblem = (id: string): Promise<CodingProblem> =>
  request<CodingProblem>(`/api/v1/coding/problems/${id}`)

export const createCodingProblem = (payload: CreateCodingProblemPayload): Promise<CodingProblem> =>
  request<CodingProblem>('/api/v1/coding/problems', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const updateCodingProblem = (
  id: string,
  payload: Partial<CreateCodingProblemPayload>
): Promise<CodingProblem> =>
  request<CodingProblem>(`/api/v1/coding/problems/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const deleteCodingProblem = (id: string): Promise<void> =>
  request<void>(`/api/v1/coding/problems/${id}`, { method: 'DELETE' })

// --- Code execution (Track B) ---

export const runCode = (payload: CodeRunRequest): Promise<CodeRunResponse> =>
  request<CodeRunResponse>('/api/v1/code/run', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

// --- AI code review & hints (Track C) ---

export const reviewCode = (payload: CodeReviewRequest): Promise<CodeReviewResponse> =>
  request<CodeReviewResponse>('/api/v1/code/review', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const getCodeHint = (payload: CodeHintRequest): Promise<CodeHintResponse> =>
  request<CodeHintResponse>('/api/v1/code/hint', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
