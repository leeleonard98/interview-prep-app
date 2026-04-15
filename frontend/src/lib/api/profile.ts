import { request } from './client'

export interface UserProfile {
  id: number
  userId: number
  displayName: string | null
  email: string | null
  targetRole: string | null
  targetCompanies: string[]
  createdAt: string
  updatedAt: string
}

export interface UpdateProfilePayload {
  displayName?: string | null
  email?: string | null
  targetRole?: string | null
  targetCompanies?: string[]
}

export const getProfile = (): Promise<UserProfile> =>
  request<UserProfile>('/api/v1/profile')

export const updateProfile = (payload: UpdateProfilePayload): Promise<UserProfile> =>
  request<UserProfile>('/api/v1/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
