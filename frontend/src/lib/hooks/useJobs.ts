'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as jobsApi from '@/lib/api/jobs'
import type { CreateJobPayload, UpdateJobPayload } from '@/lib/types/job'

export const jobKeys = {
  all: ['jobs'] as const,
  lists: () => [...jobKeys.all, 'list'] as const,
  list: (params?: jobsApi.ListJobsParams) => [...jobKeys.lists(), params] as const,
  details: () => [...jobKeys.all, 'detail'] as const,
  detail: (id: string) => [...jobKeys.details(), id] as const,
}

export const useJobs = (params?: jobsApi.ListJobsParams) =>
  useQuery({
    queryKey: jobKeys.list(params),
    queryFn: () => jobsApi.listJobs(params),
  })

export const useJob = (id: string) =>
  useQuery({
    queryKey: jobKeys.detail(id),
    queryFn: () => jobsApi.getJob(id),
    enabled: !!id,
  })

export const useCreateJob = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateJobPayload) => jobsApi.createJob(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: jobKeys.lists() }),
  })
}

export const useUpdateJob = (id: string) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateJobPayload) => jobsApi.updateJob(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: jobKeys.detail(id) })
      qc.invalidateQueries({ queryKey: jobKeys.lists() })
    },
  })
}

export const useDeleteJob = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => jobsApi.deleteJob(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: jobKeys.lists() }),
  })
}
