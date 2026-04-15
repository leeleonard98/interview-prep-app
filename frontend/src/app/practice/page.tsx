'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import AppShell from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { useUIStore, type PracticeAnswer } from '@/lib/store/uiStore'
import { getRandomQuestions } from '@/lib/api/questions'
import { useGradeAnswer } from '@/lib/hooks/useQuestions'
import type { Question, QuestionDifficulty, GradeAnswerResponse } from '@/lib/types/question'
import { cn } from '@/lib/utils'
import { CheckCircleIcon, AlertTriangleIcon, ChevronDownIcon, ChevronUpIcon, LoaderIcon } from 'lucide-react'

const COUNT_OPTIONS = [5, 10, 15, 20] as const

function difficultyVariant(d: QuestionDifficulty): 'secondary' | 'default' | 'destructive' {
  if (d === 'EASY') return 'secondary'
  if (d === 'MEDIUM') return 'default'
  if (d === 'HARD') return 'destructive'
  return 'default'
}

/* ------------------------------------------------------------------ */
/*  Setup Screen                                                       */
/* ------------------------------------------------------------------ */

function SetupScreen() {
  const [companyName, setCompanyName] = useState('')
  const [count, setCount] = useState<number>(10)
  const startPracticeSession = useUIStore((s) => s.startPracticeSession)

  const fetchQuestions = useMutation({
    mutationFn: () =>
      getRandomQuestions({
        count,
        companyName: companyName.trim() || undefined,
      }),
    onSuccess: (questions: Question[]) => {
      if (questions.length > 0) {
        startPracticeSession(
          questions.map((q) => q.id),
          questions
        )
      }
    },
  })

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <CardTitle className="text-xl">Practice Mode</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Test yourself with interview questions
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="company" className="text-sm font-medium text-foreground">
              Company (optional)
            </label>
            <Input
              id="company"
              placeholder="e.g. Google"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium text-foreground">Questions</span>
            <div role="radiogroup" aria-label="Number of questions" className="flex gap-2">
              {COUNT_OPTIONS.map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={count === n}
                  onClick={() => setCount(n)}
                  className={cn(
                    'flex-1 rounded-md py-1.5 text-sm font-medium transition-colors',
                    count === n
                      ? 'bg-foreground text-background'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {fetchQuestions.isError && (
            <p className="text-sm text-destructive">
              Failed to load questions. Please try again.
            </p>
          )}

          {fetchQuestions.isSuccess && fetchQuestions.data.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No questions found. Try a different company or add questions first.
            </p>
          )}

          <Button
            className="w-full"
            size="lg"
            onClick={() => fetchQuestions.mutate()}
            disabled={fetchQuestions.isPending}
          >
            {fetchQuestions.isPending ? 'Loading...' : 'Start Practice'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Question Screen                                                    */
/* ------------------------------------------------------------------ */

function QuestionScreen() {
  const session = useUIStore((s) => s.practiceSession)
  const submitAnswer = useUIStore((s) => s.submitPracticeAnswer)
  const advance = useUIStore((s) => s.advancePracticeSession)
  const complete = useUIStore((s) => s.completePracticeSession)
  const [answer, setAnswer] = useState('')
  const [confirmingEnd, setConfirmingEnd] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  if (!session) return null

  const { questions, questionData, currentIndex } = session
  const total = questions.length
  const questionId = questions[currentIndex]
  const question = questionData[questionId]
  const isLast = currentIndex === total - 1
  const progress = ((currentIndex + 1) / total) * 100

  const handleNext = useCallback(
    (text: string) => {
      const pa: PracticeAnswer = { questionId, answerText: text }
      submitAnswer(pa)
      setAnswer('')
      setConfirmingEnd(false)
      if (isLast) {
        complete()
      } else {
        advance()
      }
    },
    [questionId, isLast, submitAnswer, advance, complete]
  )

  useEffect(() => {
    textareaRef.current?.focus()
  }, [currentIndex])

  if (!question) return null

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3 sm:px-6">
        <span className="text-sm font-medium text-foreground">
          Question {currentIndex + 1} of {total}
        </span>
        <div className="flex items-center gap-2">
          {confirmingEnd ? (
            <>
              <Button variant="destructive" size="sm" onClick={() => {
                setConfirmingEnd(false)
                complete()
              }}>
                Confirm End
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmingEnd(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmingEnd(true)}>
              End Session
            </Button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 w-full bg-muted">
        <div
          className="h-full bg-foreground transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col items-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-2xl space-y-6">
          {/* Badges */}
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{question.company}</Badge>
            <Badge variant={difficultyVariant(question.difficulty)}>
              {question.difficulty}
            </Badge>
            <Badge variant="secondary">{question.type.replace('_', ' ')}</Badge>
          </div>

          {/* Question */}
          <p className="text-lg font-medium leading-relaxed text-foreground">
            {question.questionText}
          </p>

          {/* Answer */}
          <Textarea
            ref={textareaRef}
            aria-label="Your answer"
            placeholder="Type your answer..."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="min-h-40"
          />

          {/* Actions */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => handleNext('')}
            >
              Skip
            </Button>
            <Button
              className="flex-1"
              onClick={() => handleNext(answer)}
              disabled={!answer.trim()}
            >
              {isLast ? 'Finish' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Score Badge                                                        */
/* ------------------------------------------------------------------ */

function ScoreBadge({ score }: { score: number }) {
  const className =
    score >= 7
      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      : score >= 5
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
        : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
  return (
    <Badge className={className}>
      Score: {score}/10
    </Badge>
  )
}

/* ------------------------------------------------------------------ */
/*  AI Feedback Panel                                                  */
/* ------------------------------------------------------------------ */

function AIFeedbackPanel({ feedback }: { feedback: GradeAnswerResponse }) {
  const [showModelAnswer, setShowModelAnswer] = useState(false)

  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <ScoreBadge score={feedback.score} />
        <span className="text-sm font-medium text-foreground">{feedback.verdict}</span>
      </div>

      {feedback.strengths.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Strengths</p>
          <ul className="space-y-1">
            {feedback.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-1.5 text-sm text-foreground">
                <CheckCircleIcon className="mt-0.5 size-3.5 shrink-0 text-green-600 dark:text-green-400" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {feedback.improvements.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Areas for Improvement</p>
          <ul className="space-y-1">
            {feedback.improvements.map((imp, i) => (
              <li key={i} className="flex items-start gap-1.5 text-sm text-foreground">
                <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                {imp}
              </li>
            ))}
          </ul>
        </div>
      )}

      {feedback.starBreakdown && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">STAR Breakdown</p>
          <div className="grid gap-1 text-sm">
            {(
              ['situation', 'task', 'action', 'result'] as const
            ).map((key) => (
              <div key={key}>
                <span className="font-medium capitalize text-foreground">{key}: </span>
                <span className="text-muted-foreground">{feedback.starBreakdown![key]}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setShowModelAnswer((v) => !v)}
        aria-expanded={showModelAnswer}
        aria-controls="model-answer-panel"
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        {showModelAnswer ? (
          <ChevronUpIcon className="size-4" />
        ) : (
          <ChevronDownIcon className="size-4" />
        )}
        Model Answer
      </button>

      {showModelAnswer && (
        <div id="model-answer-panel" className="rounded-md bg-muted/50 p-3 space-y-2">
          <p className="text-sm whitespace-pre-wrap text-foreground">
            {feedback.modelAnswer.text}
          </p>
          {feedback.modelAnswer.keyPoints.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Key Points</p>
              <ul className="list-disc list-inside text-sm text-muted-foreground space-y-0.5">
                {feedback.modelAnswer.keyPoints.map((kp, i) => (
                  <li key={i}>{kp}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Results Question Card (with Get Feedback)                         */
/* ------------------------------------------------------------------ */

function ResultsQuestionCard({
  index,
  question,
  answer,
}: {
  index: number
  question: Question
  answer: PracticeAnswer
}) {
  const gradeAnswer = useGradeAnswer()
  const [feedback, setFeedback] = useState<GradeAnswerResponse | null>(null)
  const isSkipped = !answer.answerText

  const handleGetFeedback = () => {
    gradeAnswer.mutate(
      { questionId: answer.questionId, answer: answer.answerText },
      { onSuccess: (data) => setFeedback(data) }
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm">
            {index + 1}. {question.questionText}
          </CardTitle>
          <Badge
            variant={answer.answerText ? 'secondary' : 'outline'}
            className="shrink-0"
          >
            {answer.answerText ? 'Answered' : 'Skipped'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {answer.answerText && (
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
            {answer.answerText}
          </p>
        )}

        {/* Feedback section */}
        {feedback ? (
          <AIFeedbackPanel feedback={feedback} />
        ) : (
          <div className="flex items-center gap-2">
            {isSkipped ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span className="inline-flex">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled
                      >
                        Get Feedback
                      </Button>
                    </span>
                  }
                />
                <TooltipContent>Skipped — no answer to grade</TooltipContent>
              </Tooltip>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={handleGetFeedback}
                disabled={gradeAnswer.isPending}
              >
                {gradeAnswer.isPending ? (
                  <>
                    <LoaderIcon className="size-3.5 animate-spin" />
                    Grading...
                  </>
                ) : (
                  'Get Feedback'
                )}
              </Button>
            )}
            {gradeAnswer.isError && (
              <p className="text-xs text-destructive">
                Failed to grade. Try again.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/*  Results Screen                                                     */
/* ------------------------------------------------------------------ */

function ResultsScreen() {
  const session = useUIStore((s) => s.practiceSession)
  const endSession = useUIStore((s) => s.endPracticeSession)

  if (!session) return null

  const { answers, questionData, questions } = session
  const answered = answers.filter((a) => a.answerText.length > 0).length
  const skipped = answers.filter((a) => a.answerText.length === 0).length

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3 sm:px-6">
        <span className="text-sm font-medium text-foreground">Practice Complete</span>
        <Button variant="ghost" size="sm" onClick={endSession}>
          Close
        </Button>
      </div>

      <div className="flex flex-1 flex-col items-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-2xl space-y-6">
          {/* Summary */}
          <div className="flex gap-4">
            <Card size="sm" className="flex-1">
              <CardHeader className="items-center text-center">
                <p className="text-xs text-muted-foreground">Answered</p>
                <CardTitle className="text-2xl">{answered}</CardTitle>
              </CardHeader>
            </Card>
            <Card size="sm" className="flex-1">
              <CardHeader className="items-center text-center">
                <p className="text-xs text-muted-foreground">Skipped</p>
                <CardTitle className="text-2xl">{skipped}</CardTitle>
              </CardHeader>
            </Card>
            <Card size="sm" className="flex-1">
              <CardHeader className="items-center text-center">
                <p className="text-xs text-muted-foreground">Total</p>
                <CardTitle className="text-2xl">{answers.length}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Question-by-question review */}
          <div className="space-y-4">
            {answers.map((a, i) => {
              const qId = questions[i]
              const q = questionData[qId]
              if (!q) return null
              return (
                <ResultsQuestionCard
                  key={qId}
                  index={i}
                  question={q}
                  answer={a}
                />
              )
            })}
          </div>

          {/* Practice again */}
          <Button className="w-full" size="lg" onClick={endSession}>
            Practice Again
          </Button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function PracticePage() {
  const session = useUIStore((s) => s.practiceSession)

  const isActive = session !== null && !session.sessionComplete
  const isComplete = session !== null && session.sessionComplete

  let content: React.ReactNode
  if (isComplete) {
    content = <ResultsScreen />
  } else if (isActive) {
    content = <QuestionScreen />
  } else {
    content = <SetupScreen />
  }

  return <AppShell bare>{content}</AppShell>
}
