'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as codingApi from '@/lib/api/coding'
import type { CreateCodingProblemPayload, CodeRunRequest, CodeReviewRequest, CodeHintRequest } from '@/lib/types/coding'

export const codingProblemKeys = {
  all: ['codingProblems'] as const,
  lists: () => [...codingProblemKeys.all, 'list'] as const,
  list: (params?: codingApi.ListCodingProblemsParams) =>
    [...codingProblemKeys.lists(), params] as const,
  details: () => [...codingProblemKeys.all, 'detail'] as const,
  detail: (id: string) => [...codingProblemKeys.details(), id] as const,
}

export const useCodingProblems = (params?: codingApi.ListCodingProblemsParams) =>
  useQuery({
    queryKey: codingProblemKeys.list(params),
    queryFn: () => codingApi.listCodingProblems(params),
  })

export const useCodingProblem = (id: string) =>
  useQuery({
    queryKey: codingProblemKeys.detail(id),
    queryFn: () => codingApi.getCodingProblem(id),
    enabled: !!id,
  })

export const useCreateCodingProblem = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateCodingProblemPayload) =>
      codingApi.createCodingProblem(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: codingProblemKeys.lists() }),
  })
}

export const useUpdateCodingProblem = (id: string) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<CreateCodingProblemPayload>) =>
      codingApi.updateCodingProblem(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: codingProblemKeys.lists() })
      qc.invalidateQueries({ queryKey: codingProblemKeys.detail(id) })
    },
  })
}

export const useDeleteCodingProblem = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => codingApi.deleteCodingProblem(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: codingProblemKeys.lists() }),
  })
}

// --- Code execution (Track B) ---

export const useRunCode = () =>
  useMutation({
    mutationFn: (payload: CodeRunRequest) => codingApi.runCode(payload),
  })

// --- AI code review & hints (Track C) ---

export const useReviewCode = () =>
  useMutation({
    mutationFn: (payload: CodeReviewRequest) => codingApi.reviewCode(payload),
  })

export const useGetHint = () =>
  useMutation({
    mutationFn: (payload: CodeHintRequest) => codingApi.getCodeHint(payload),
  })
