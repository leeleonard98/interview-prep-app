'use client'

import { useState, useEffect, useRef } from 'react'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useProfile, useUpdateProfile } from '@/lib/hooks/useProfile'

export default function SettingsPage() {
  const { data: profile, isLoading, isError } = useProfile()
  const updateProfile = useUpdateProfile()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [targetCompanies, setTargetCompanies] = useState('')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const hasPopulated = useRef(false)

  // Populate form when profile loads (once)
  useEffect(() => {
    if (profile && !hasPopulated.current) {
      setDisplayName(profile.displayName ?? '')
      setEmail(profile.email ?? '')
      setTargetRole(profile.targetRole ?? '')
      setTargetCompanies(profile.targetCompanies.join(', '))
      hasPopulated.current = true
    }
  }, [profile])

  // Clear save status after 3 seconds
  useEffect(() => {
    if (saveStatus === 'idle') return
    const timer = setTimeout(() => setSaveStatus('idle'), 3000)
    return () => clearTimeout(timer)
  }, [saveStatus])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const companies = targetCompanies
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    updateProfile.mutate(
      {
        displayName: displayName.trim() || null,
        email: email.trim() || null,
        targetRole: targetRole.trim() || null,
        targetCompanies: companies,
      },
      {
        onSuccess: () => setSaveStatus('success'),
        onError: () => setSaveStatus('error'),
      }
    )
  }

  return (
    <AppShell>
      <PageHeader title="Settings" description="Manage your profile and preferences" />
      <div className="px-4 sm:px-6 py-6">
        {isLoading ? (
          <div className="max-w-lg space-y-4">
            <Skeleton className="h-10 w-48 rounded-xl" />
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-sm text-destructive">
            Failed to load profile. Please refresh the page.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="max-w-lg space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="displayName" className="text-sm font-medium text-foreground">
                    Display Name
                  </label>
                  <Input
                    id="displayName"
                    placeholder="Your name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="email" className="text-sm font-medium text-foreground">
                    Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="targetRole" className="text-sm font-medium text-foreground">
                    Target Role
                  </label>
                  <Input
                    id="targetRole"
                    placeholder="e.g. Senior Software Engineer"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="targetCompanies" className="text-sm font-medium text-foreground">
                    Target Companies
                  </label>
                  <Input
                    id="targetCompanies"
                    placeholder="Google, Apple, Meta"
                    value={targetCompanies}
                    onChange={(e) => setTargetCompanies(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Separate with commas</p>
                </div>
              </CardContent>
            </Card>

            {saveStatus === 'success' && (
              <p className="text-sm text-green-600 dark:text-green-400">Profile saved successfully.</p>
            )}
            {saveStatus === 'error' && (
              <p className="text-sm text-destructive">Failed to save. Please try again.</p>
            )}

            <Button type="submit" disabled={updateProfile.isPending}>
              {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        )}
      </div>
    </AppShell>
  )
}
