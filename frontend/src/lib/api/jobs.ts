import { request } from './client'
import type { Job, CreateJobPayload, UpdateJobPayload } from '@/lib/types/job'

export interface ListJobsParams {
  status?: string
  search?: string
  sort?: string
  page?: number
  pageSize?: number
}

export const listJobs = (params?: ListJobsParams): Promise<Job[]> => {
  const qs = new URLSearchParams()
  if (params?.status) qs.set('status', params.status)
  if (params?.search) qs.set('search', params.search)
  if (params?.sort) qs.set('sort', params.sort)
  if (params?.page !== undefined) qs.set('page', String(params.page))
  if (params?.pageSize !== undefined) qs.set('pageSize', String(params.pageSize))
  const query = qs.toString()
  return request<Job[]>(`/api/v1/applications${query ? `?${query}` : ''}`)
}

export const getJob = (id: string): Promise<Job> =>
  request<Job>(`/api/v1/applications/${id}`)

export const createJob = (payload: CreateJobPayload): Promise<Job> =>
  request<Job>('/api/v1/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const updateJob = (id: string, payload: UpdateJobPayload): Promise<Job> =>
  request<Job>(`/api/v1/applications/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export const patchJobStatus = (
  id: string,
  status: string,
  roundsReached?: number
): Promise<Job> =>
  request<Job>(`/api/v1/applications/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, roundsReached }),
  })

export const deleteJob = (id: string): Promise<void> =>
  request<void>(`/api/v1/applications/${id}`, { method: 'DELETE' })
