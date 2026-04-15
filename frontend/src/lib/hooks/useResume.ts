'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as resumeApi from '@/lib/api/resume'

export const resumeKeys = {
  all: ['resumes'] as const,
  lists: () => [...resumeKeys.all, 'list'] as const,
  list: (applicationId?: string) => [...resumeKeys.lists(), applicationId] as const,
  detail: (id: string) => [...resumeKeys.all, 'detail', id] as const,
}

export const useResumes = (applicationId?: string) =>
  useQuery({
    queryKey: resumeKeys.list(applicationId),
    queryFn: () => resumeApi.listResumes(applicationId),
  })

export const useResume = (id: string) =>
  useQuery({
    queryKey: resumeKeys.detail(id),
    queryFn: () => resumeApi.getResume(id),
    enabled: !!id,
  })

export const useUploadResume = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (formData: FormData) => resumeApi.uploadResume(formData),
    onSuccess: () => qc.invalidateQueries({ queryKey: resumeKeys.lists() }),
  })
}

export const useTuneResume = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      resumeId,
      applicationId,
      additionalNotes,
    }: {
      resumeId: string
      applicationId: string
      additionalNotes?: string
    }) => resumeApi.tuneResume(resumeId, applicationId, additionalNotes),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: resumeKeys.list(variables.applicationId) })
    },
  })
}

export const useDeleteResume = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, applicationId }: { id: string; applicationId: string }) =>
      resumeApi.deleteResume(id),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: resumeKeys.list(variables.applicationId) })
    },
  })
}
