'use client'

import { useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/button'
import QuestionList from '@/components/questions/QuestionList'
import QuestionForm from '@/components/questions/QuestionForm'
import { useQuestions } from '@/lib/hooks/useQuestions'
import { cn } from '@/lib/utils'
import type { QuestionType } from '@/lib/types/question'

type FilterKey = 'ALL' | QuestionType

const TYPE_FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'BEHAVIORAL', label: 'Behavioral' },
  { key: 'TECHNICAL', label: 'Technical' },
  { key: 'SYSTEM_DESIGN', label: 'System Design' },
  { key: 'DOMAIN', label: 'Domain' },
]

export default function CompanyQuestionsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const companyName = decodeURIComponent(companySlug)

  const { data: companyQuestions, isLoading } = useQuestions({ company: companyName })

  const [typeFilter, setTypeFilter] = useState<FilterKey>('ALL')
  const [showForm, setShowForm] = useState(false)

  const filteredQuestions = useMemo(() => {
    if (!companyQuestions) return undefined
    if (typeFilter === 'ALL') return companyQuestions
    return companyQuestions.filter((q) => q.type === typeFilter)
  }, [companyQuestions, typeFilter])

  return (
    <AppShell>
      <PageHeader
        title={`${companyName} Interview Questions`}
        actions={
          <Button variant="ghost" size="sm" nativeButton={false} render={<Link href="/questions" />}>
            Back
          </Button>
        }
      />
      <div className="px-4 sm:px-6 py-6 space-y-4">
        {/* Type filter tabs */}
        <div role="group" aria-label="Filter by question type" className="flex flex-wrap gap-1.5">
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.key}
              aria-pressed={typeFilter === f.key}
              onClick={() => setTypeFilter(f.key)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                typeFilter === f.key
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-muted-foreground hover:text-foreground'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <QuestionList
          questions={filteredQuestions}
          isLoading={isLoading}
          emptyMessage={`No ${typeFilter === 'ALL' ? '' : typeFilter.toLowerCase().replace('_', ' ') + ' '}questions for ${companyName} yet`}
        />

        {!showForm ? (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            + Add Question
          </button>
        ) : (
          <div className="border rounded-lg p-4 max-w-lg">
            <QuestionForm
              company={companyName}
              onSuccess={() => setShowForm(false)}
            />
          </div>
        )}
      </div>
    </AppShell>
  )
}
