'use client'

import { useState, type FormEvent } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { useCreateQuestion } from '@/lib/hooks/useQuestions'
import type { QuestionType, QuestionDifficulty, CreateQuestionPayload } from '@/lib/types/question'

interface QuestionFormProps {
  company: string
  applicationId?: string
  onSuccess?: () => void
}

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'BEHAVIORAL', label: 'Behavioral' },
  { value: 'TECHNICAL', label: 'Technical' },
  { value: 'SYSTEM_DESIGN', label: 'System Design' },
  { value: 'DOMAIN', label: 'Domain' },
]

const DIFFICULTIES: { value: QuestionDifficulty; label: string }[] = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HARD', label: 'Hard' },
]

export default function QuestionForm({ company, applicationId, onSuccess }: QuestionFormProps) {
  const createQuestion = useCreateQuestion()

  const [questionText, setQuestionText] = useState('')
  const [type, setType] = useState<QuestionType>('BEHAVIORAL')
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('MEDIUM')
  const [answerText, setAnswerText] = useState('')
  const [error, setError] = useState('')

  function reset() {
    setQuestionText('')
    setType('BEHAVIORAL')
    setDifficulty('MEDIUM')
    setAnswerText('')
    setError('')
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!questionText.trim()) {
      setError('Question text is required')
      return
    }

    const payload: CreateQuestionPayload = {
      company,
      questionText: questionText.trim(),
      type,
      difficulty,
      ...(applicationId && { applicationId }),
      ...(answerText.trim() && { answerText: answerText.trim() }),
    }

    try {
      await createQuestion.mutateAsync(payload)
      reset()
      onSuccess?.()
    } catch {
      setError('Failed to create question. Please try again.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="space-y-1.5">
        <label htmlFor="questionText" className="text-sm font-medium text-foreground">
          Question *
        </label>
        <Textarea
          id="questionText"
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          placeholder="Enter the interview question..."
          rows={3}
          aria-invalid={!!error && !questionText.trim()}
        />
      </div>

      <div className="flex gap-4">
        <div className="space-y-1.5 flex-1">
          <label className="text-sm font-medium text-foreground">Type</label>
          <Select value={type} onValueChange={(val) => setType(val as QuestionType)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUESTION_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 flex-1">
          <label className="text-sm font-medium text-foreground">Difficulty</label>
          <Select value={difficulty} onValueChange={(val) => setDifficulty(val as QuestionDifficulty)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DIFFICULTIES.map((d) => (
                <SelectItem key={d.value} value={d.value}>
                  {d.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="answerText" className="text-sm font-medium text-foreground">
          Answer (optional)
        </label>
        <Textarea
          id="answerText"
          value={answerText}
          onChange={(e) => setAnswerText(e.target.value)}
          placeholder="Your answer..."
          rows={3}
        />
      </div>

      <Button type="submit" disabled={createQuestion.isPending}>
        {createQuestion.isPending ? 'Adding...' : 'Add Question'}
      </Button>
    </form>
  )
}
