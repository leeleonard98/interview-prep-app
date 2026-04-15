'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as coverLetterApi from '@/lib/api/cover-letter'
import type { GenerateCoverLetterPayload } from '@/lib/types/cover-letter'

export const coverLetterKeys = {
  all: ['cover-letters'] as const,
  lists: () => [...coverLetterKeys.all, 'list'] as const,
  list: (applicationId: string) => [...coverLetterKeys.lists(), applicationId] as const,
  detail: (id: string) => [...coverLetterKeys.all, 'detail', id] as const,
}

export const useCoverLetters = (applicationId: string) =>
  useQuery({
    queryKey: coverLetterKeys.list(applicationId),
    queryFn: () => coverLetterApi.listCoverLetters(applicationId),
    enabled: !!applicationId,
  })

export const useGenerateCoverLetter = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      applicationId,
      payload,
    }: {
      applicationId: string
      payload: GenerateCoverLetterPayload
    }) => coverLetterApi.generateCoverLetter(applicationId, payload),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({
        queryKey: coverLetterKeys.list(variables.applicationId),
      })
    },
  })
}

export const useDeleteCoverLetter = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, applicationId }: { id: string; applicationId: string }) =>
      coverLetterApi.deleteCoverLetter(id),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: coverLetterKeys.list(variables.applicationId) })
    },
  })
}
