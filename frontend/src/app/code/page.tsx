'use client'

import { useState, useCallback, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { LanguageSelector } from '@/components/code/LanguageSelector'
import { ExecutionOutput } from '@/components/code/ExecutionOutput'
import { AIFeedbackPanel } from '@/components/code/AIFeedbackPanel'
import { useCodingProblem, useRunCode, useReviewCode, useGetHint } from '@/lib/hooks/useCodingProblems'
import type { Language, CodeRunResponse, CodeReviewResponse, CodeHintResponse } from '@/lib/types/coding'
import {
  ArrowLeftIcon,
  PlayIcon,
  SparklesIcon,
  LightbulbIcon,
  LoaderIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from 'lucide-react'

const CodeEditor = dynamic(
  () => import('@/components/code/CodeEditor').then((mod) => mod.CodeEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        Loading editor...
      </div>
    ),
  }
)

const STARTER_CODE: Record<Language, string> = {
  javascript: '// Write your solution here\nfunction solution() {\n  \n}\n',
  python: '# Write your solution here\ndef solution():\n    pass\n',
  typescript: '// Write your solution here\nfunction solution(): void {\n  \n}\n',
  java: '// Java execution not supported in this environment\n// Use JavaScript or Python\n',
}

type AIPanel =
  | { type: 'none' }
  | { type: 'hint'; data: CodeHintResponse }
  | { type: 'review'; data: CodeReviewResponse }

function CodePageContent() {
  const searchParams = useSearchParams()
  const problemId = searchParams.get('problemId')

  const [language, setLanguage] = useState<Language>('javascript')
  const [code, setCode] = useState(STARTER_CODE.javascript)
  const [result, setResult] = useState<CodeRunResponse | null>(null)
  const [aiPanel, setAiPanel] = useState<AIPanel>({ type: 'none' })
  const [activeTab, setActiveTab] = useState<string>('output')

  // Problem panel state
  const [problemPanelOpen, setProblemPanelOpen] = useState(true)
  const [problemStatement, setProblemStatement] = useState('')

  // Fetch problem if loaded with ?problemId=
  const { data: fetchedProblem, isLoading: problemLoading } = useCodingProblem(
    problemId ?? ''
  )

  // Pre-fill problem statement from fetched problem
  useEffect(() => {
    if (fetchedProblem) {
      const parts: string[] = []
      parts.push(fetchedProblem.title)
      if (fetchedProblem.description) {
        parts.push('\n' + fetchedProblem.description)
      }
      if (fetchedProblem.constraintsText) {
        parts.push('\nConstraints:\n' + fetchedProblem.constraintsText)
      }
      setProblemStatement(parts.join('\n'))
    }
  }, [fetchedProblem])

  const runCode = useRunCode()
  const reviewCode = useReviewCode()
  const getHint = useGetHint()

  const handleLanguageChange = useCallback(
    (lang: Language) => {
      setLanguage(lang)
      setCode(STARTER_CODE[lang])
      setResult(null)
      setAiPanel({ type: 'none' })
    },
    []
  )

  const handleRun = useCallback(() => {
    runCode.mutate(
      {
        language,
        code,
        problemId: problemId ?? undefined,
      },
      {
        onSuccess: (data) => {
          setResult(data)
          setActiveTab('output')
        },
      }
    )
  }, [language, code, problemId, runCode])

  const handleReview = useCallback(() => {
    if (!problemStatement.trim()) return
    reviewCode.mutate(
      {
        problemId: problemId ?? undefined,
        problemStatement: problemId ? undefined : problemStatement,
        language,
        code,
      },
      {
        onSuccess: (data) => {
          setAiPanel({ type: 'review', data })
          setActiveTab('ai')
        },
      }
    )
  }, [problemId, problemStatement, language, code, reviewCode])

  const handleHint = useCallback(() => {
    if (!problemStatement.trim()) return
    getHint.mutate(
      {
        problemId: problemId ?? undefined,
        problemStatement: problemId ? undefined : problemStatement,
        language,
        code,
      },
      {
        onSuccess: (data) => {
          setAiPanel({ type: 'hint', data })
          setActiveTab('ai')
        },
      }
    )
  }, [problemId, problemStatement, language, code, getHint])

  const isJava = language === 'java'
  const pageTitle = problemId ? (fetchedProblem?.title ?? 'Code Editor') : 'Playground'
  const aiLoading = reviewCode.isPending || getHint.isPending
  const hasProblem = problemStatement.trim().length > 0

  return (
    <AppShell bare>
      <div className="flex flex-col h-screen">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-2 shrink-0">
          <div className="flex items-center gap-3">
            <Link
              href="/coding"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeftIcon className="size-4" />
              Back
            </Link>
            <span className="text-sm font-medium text-foreground">{pageTitle}</span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSelector value={language} onChange={handleLanguageChange} />

            {/* Get Hint button */}
            {hasProblem ? (
              <Button
                size="sm"
                variant="outline"
                onClick={handleHint}
                disabled={getHint.isPending || !code.trim()}
              >
                {getHint.isPending ? (
                  <LoaderIcon className="size-3.5 animate-spin" data-icon="inline-start" />
                ) : (
                  <LightbulbIcon className="size-3.5" data-icon="inline-start" />
                )}
                Hint
              </Button>
            ) : (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span className="inline-flex">
                      <Button size="sm" variant="outline" disabled>
                        <LightbulbIcon className="size-3.5" data-icon="inline-start" />
                        Hint
                      </Button>
                    </span>
                  }
                />
                <TooltipContent>Add a problem statement first</TooltipContent>
              </Tooltip>
            )}

            {/* Review Code button */}
            {hasProblem ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={handleReview}
                disabled={reviewCode.isPending || !code.trim()}
              >
                {reviewCode.isPending ? (
                  <LoaderIcon className="size-3.5 animate-spin" data-icon="inline-start" />
                ) : (
                  <SparklesIcon className="size-3.5" data-icon="inline-start" />
                )}
                Review
              </Button>
            ) : (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span className="inline-flex">
                      <Button size="sm" variant="secondary" disabled>
                        <SparklesIcon className="size-3.5" data-icon="inline-start" />
                        Review
                      </Button>
                    </span>
                  }
                />
                <TooltipContent>Add a problem statement first</TooltipContent>
              </Tooltip>
            )}

            {/* Run button */}
            <Button
              size="sm"
              onClick={handleRun}
              disabled={runCode.isPending || isJava}
              title={isJava ? 'Java execution not supported' : undefined}
            >
              <PlayIcon className="size-3.5" data-icon="inline-start" />
              {runCode.isPending ? 'Running...' : 'Run'}
            </Button>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Collapsible problem panel */}
          <div className="shrink-0 border-b border-border bg-muted/40">
            <button
              onClick={() => setProblemPanelOpen((o) => !o)}
              className="flex items-center gap-2 w-full px-4 py-2 text-sm font-medium text-foreground hover:bg-muted/60 transition-colors text-left"
              aria-expanded={problemPanelOpen}
            >
              {problemPanelOpen ? (
                <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
              )}
              Problem
              {problemLoading && (
                <LoaderIcon className="size-3.5 animate-spin ml-1 text-muted-foreground" />
              )}
              {!hasProblem && !problemLoading && (
                <span className="ml-auto text-xs text-muted-foreground font-normal">
                  Paste a problem to enable AI features
                </span>
              )}
            </button>

            {problemPanelOpen && (
              <div className="px-4 pb-3">
                <textarea
                  value={problemStatement}
                  onChange={(e) => setProblemStatement(e.target.value)}
                  placeholder="Paste your problem statement here (e.g. from NeetCode, LeetCode, etc.)"
                  className="w-full min-h-[120px] max-h-[240px] resize-y rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 font-mono"
                  aria-label="Problem statement"
                />
              </div>
            )}
          </div>

          {/* Editor area */}
          <div className="flex-1 min-h-0 flex flex-col">
            {/* Monaco editor */}
            <div className="flex-[3] min-h-0">
              <CodeEditor
                value={code}
                onChange={setCode}
                language={language}
              />
            </div>

            {/* Output / AI Feedback panel */}
            <div className="h-[240px] shrink-0 border-t border-border bg-card overflow-hidden flex flex-col">
              <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as string)}>
                <TabsList className="mx-2 mt-1">
                  <TabsTrigger value="output">Output</TabsTrigger>
                  <TabsTrigger value="ai">
                    AI Feedback
                    {aiLoading && (
                      <LoaderIcon className="size-3 animate-spin ml-1" />
                    )}
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="output" className="flex-1 overflow-y-auto">
                  <ExecutionOutput
                    result={result}
                    isRunning={runCode.isPending}
                  />
                </TabsContent>
                <TabsContent value="ai" className="flex-1 overflow-y-auto">
                  {aiLoading ? (
                    <div className="flex items-center gap-2 p-4 text-muted-foreground text-sm">
                      <LoaderIcon className="size-4 animate-spin" />
                      {reviewCode.isPending ? 'Reviewing your code...' : 'Generating hint...'}
                    </div>
                  ) : (
                    <AIFeedbackPanel {...aiPanel} />
                  )}
                  {(reviewCode.isError || getHint.isError) && (
                    <div className="px-4 pb-2 text-sm text-destructive">
                      Failed to get AI feedback. Please try again.
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  )
}

export default function CodePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center text-muted-foreground text-sm">
          Loading...
        </div>
      }
    >
      <CodePageContent />
    </Suspense>
  )
}
