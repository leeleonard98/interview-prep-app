'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useQuestions } from '@/lib/hooks/useQuestions'

export default function QuestionsPage() {
  const { data: questions, isLoading } = useQuestions()
  const [search, setSearch] = useState('')

  const companyGroups = useMemo(() => {
    if (!questions) return []
    const map = new Map<string, number>()
    for (const q of questions) {
      map.set(q.company, (map.get(q.company) ?? 0) + 1)
    }
    return Array.from(map.entries())
      .map(([company, count]) => ({ company, count }))
      .sort((a, b) => b.count - a.count)
  }, [questions])

  const filtered = useMemo(() => {
    if (!search.trim()) return companyGroups
    const term = search.toLowerCase()
    return companyGroups.filter((g) => g.company.toLowerCase().includes(term))
  }, [companyGroups, search])

  return (
    <AppShell>
      <PageHeader title="Question Bank" description="Browse interview questions by company" />
      <div className="px-4 sm:px-6 py-6 space-y-4">
        <Input
          placeholder="Search companies..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
          aria-label="Search companies"
        />

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-muted-foreground">
              {companyGroups.length === 0
                ? 'No questions yet — add some from an application page'
                : 'No companies match your search'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((group) => (
              <Link
                key={group.company}
                href={`/questions/${encodeURIComponent(group.company)}`}
                className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
              >
                <Card className="transition-shadow hover:shadow-md cursor-pointer h-full">
                  <CardHeader>
                    <CardTitle>{group.company}</CardTitle>
                    <CardDescription>
                      {group.count} {group.count === 1 ? 'question' : 'questions'}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
