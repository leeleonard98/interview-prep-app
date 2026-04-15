import { Skeleton } from '@/components/ui/skeleton'
import QuestionCard from './QuestionCard'
import type { Question } from '@/lib/types/question'

interface QuestionListProps {
  questions?: Question[]
  isLoading?: boolean
  emptyMessage?: string
}

export default function QuestionList({
  questions,
  isLoading,
  emptyMessage = 'No questions yet — add one or generate with AI',
}: QuestionListProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    )
  }

  if (!questions || questions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {questions.map((q) => (
        <QuestionCard key={q.id} question={q} />
      ))}
    </div>
  )
}
