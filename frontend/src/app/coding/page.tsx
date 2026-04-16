'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardAction } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Pencil, Plus, ExternalLink } from 'lucide-react'
import { useCodingProblems, useDeleteCodingProblem } from '@/lib/hooks/useCodingProblems'
import type { CodingDifficulty } from '@/lib/types/coding'

const DIFFICULTIES: CodingDifficulty[] = ['EASY', 'MEDIUM', 'HARD']

const DIFFICULTY_COLORS: Record<CodingDifficulty, string> = {
  EASY: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  MEDIUM: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  HARD: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
}

export default function CodingProblemsPage() {
  const [selectedDifficulty, setSelectedDifficulty] = useState<CodingDifficulty | null>(null)
  const [tagSearch, setTagSearch] = useState('')

  const queryParams = useMemo(() => {
    const params: { difficulty?: string; tag?: string } = {}
    if (selectedDifficulty) params.difficulty = selectedDifficulty
    if (tagSearch.trim()) params.tag = tagSearch.trim()
    return Object.keys(params).length > 0 ? params : undefined
  }, [selectedDifficulty, tagSearch])

  const { data: problems, isLoading, isError } = useCodingProblems(queryParams)
  const deleteMutation = useDeleteCodingProblem()

  return (
    <AppShell>
      <PageHeader
        title="Coding Problems"
        description="Manage your coding problem bank"
        actions={
          <Button render={<Link href="/coding/new" />}>
            <Plus className="w-4 h-4" data-icon="inline-start" />
            Add Problem
          </Button>
        }
      />

      <div className="px-4 sm:px-6 py-6 space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Difficulty filter badges */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedDifficulty(null)}
              className={`text-xs font-medium px-2.5 py-1 rounded-full border transition-colors ${
                selectedDifficulty === null
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-transparent text-muted-foreground border-border hover:border-foreground'
              }`}
            >
              All
            </button>
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                onClick={() => setSelectedDifficulty(selectedDifficulty === d ? null : d)}
                className={`text-xs font-medium px-2.5 py-1 rounded-full border transition-colors ${
                  selectedDifficulty === d
                    ? DIFFICULTY_COLORS[d] + ' border-transparent'
                    : 'bg-transparent text-muted-foreground border-border hover:border-foreground'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Tag search */}
          <Input
            placeholder="Search by tag..."
            value={tagSearch}
            onChange={(e) => setTagSearch(e.target.value)}
            className="max-w-xs"
            aria-label="Search by tag"
          />
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-destructive">
              Failed to load problems. Please try again.
            </p>
          </div>
        ) : !problems || problems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-muted-foreground">
              No coding problems yet. Add your first problem to get started.
            </p>
            <Button className="mt-4" render={<Link href="/coding/new" />}>
              <Plus className="w-4 h-4" data-icon="inline-start" />
              Add Problem
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {problems.map((problem) => (
              <Card key={problem.id} className="relative">
                <CardHeader>
                  <CardTitle className="pr-8">{problem.title}</CardTitle>
                  <CardAction>
                    <Link
                      href={`/coding/${problem.id}/edit`}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={`Edit ${problem.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Link>
                  </CardAction>
                  <CardDescription className="line-clamp-2">
                    {problem.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Difficulty badge */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={DIFFICULTY_COLORS[problem.difficulty]}>
                      {problem.difficulty}
                    </Badge>
                    {problem.source === 'LEETCODE' && (
                      <Badge variant="outline">LeetCode</Badge>
                    )}
                  </div>

                  {/* Tags */}
                  {problem.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {problem.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Companies */}
                  {problem.companies.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {problem.companies.map((company) => (
                        <Badge key={company} variant="outline" className="text-xs">
                          {company}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      render={<Link href={`/code?problemId=${problem.id}`} />}
                    >
                      <ExternalLink className="w-3.5 h-3.5" data-icon="inline-start" />
                      Open in Editor
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (confirm('Delete this problem?')) {
                          deleteMutation.mutate(problem.id)
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
