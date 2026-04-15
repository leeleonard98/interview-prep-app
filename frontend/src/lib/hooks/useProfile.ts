'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as profileApi from '@/lib/api/profile'
import type { UpdateProfilePayload } from '@/lib/api/profile'

export const profileKeys = {
  all: ['profile'] as const,
  detail: () => [...profileKeys.all, 'detail'] as const,
}

export const useProfile = () =>
  useQuery({
    queryKey: profileKeys.detail(),
    queryFn: () => profileApi.getProfile(),
  })

export const useUpdateProfile = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => profileApi.updateProfile(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: profileKeys.detail() }),
  })
}
