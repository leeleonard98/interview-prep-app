'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as questionsApi from '@/lib/api/questions'
import type { CreateQuestionPayload, GenerateQuestionsPayload } from '@/lib/types/question'

export const questionKeys = {
  all: ['questions'] as const,
  lists: () => [...questionKeys.all, 'list'] as const,
  list: (params?: questionsApi.ListQuestionsParams) => [...questionKeys.lists(), params] as const,
  details: () => [...questionKeys.all, 'detail'] as const,
  detail: (id: string) => [...questionKeys.details(), id] as const,
}

export const useQuestions = (params?: questionsApi.ListQuestionsParams) =>
  useQuery({
    queryKey: questionKeys.list(params),
    queryFn: () => questionsApi.listQuestions(params),
  })

export const useQuestion = (id: string) =>
  useQuery({
    queryKey: questionKeys.detail(id),
    queryFn: () => questionsApi.getQuestion(id),
    enabled: !!id,
  })

export const useCreateQuestion = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateQuestionPayload) => questionsApi.createQuestion(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: questionKeys.lists() }),
  })
}

export const useDeleteQuestion = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => questionsApi.deleteQuestion(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: questionKeys.lists() }),
  })
}

export const useGenerateQuestions = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: GenerateQuestionsPayload) => questionsApi.generateQuestions(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: questionKeys.lists() }),
  })
}

export const useGradeAnswer = () =>
  useMutation({
    mutationFn: ({ questionId, answer }: { questionId: string; answer: string }) =>
      questionsApi.gradeAnswer(questionId, answer),
  })
