'use client'

import { useState } from 'react'
import { Card, CardHeader, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Question } from '@/lib/types/question'

interface QuestionCardProps {
  question: Question
}

const DIFFICULTY_COLORS: Record<string, string> = {
  EASY: 'bg-green-100 text-green-800',
  MEDIUM: 'bg-yellow-100 text-yellow-800',
  HARD: 'bg-red-100 text-red-800',
}

const TYPE_LABELS: Record<string, string> = {
  BEHAVIORAL: 'Behavioral',
  TECHNICAL: 'Technical',
  SYSTEM_DESIGN: 'System Design',
  DOMAIN: 'Domain',
}

export default function QuestionCard({ question }: QuestionCardProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <Card>
      <CardHeader>
        <div className="space-y-2">
          <p className="text-sm font-medium leading-snug">{question.questionText}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary" className={DIFFICULTY_COLORS[question.difficulty]}>
              {question.difficulty.charAt(0) + question.difficulty.slice(1).toLowerCase()}
            </Badge>
            <Badge variant="outline">
              {TYPE_LABELS[question.type] ?? question.type}
            </Badge>
            {question.source === 'AI_GENERATED' ? (
              <Badge variant="secondary" className="bg-violet-100 text-violet-800">AI</Badge>
            ) : (
              <Badge variant="secondary" className="bg-emerald-100 text-emerald-800">Verified</Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={`answer-${question.id}`}
          onClick={() => setExpanded(!expanded)}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {expanded ? 'Hide answer' : 'Show answer'}
        </button>
        {expanded && (
          <div
            id={`answer-${question.id}`}
            className={cn(
              'mt-2 rounded-md bg-muted/50 p-3 text-sm',
              !question.answerText && 'italic text-muted-foreground'
            )}
          >
            {question.answerText || 'No answer yet'}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
