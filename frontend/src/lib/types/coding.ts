export type CodingDifficulty = 'EASY' | 'MEDIUM' | 'HARD'
export type ProblemSource = 'CUSTOM' | 'LEETCODE'

export interface ProblemExample {
  input: string
  output: string
  explanation?: string
}

export interface CodingProblem {
  id: string
  title: string
  description: string
  difficulty: CodingDifficulty
  tags: string[]
  constraintsText: string | null
  examples: ProblemExample[]
  companies: string[]
  source: ProblemSource
  leetcodeSlug: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateCodingProblemPayload {
  title: string
  description: string
  difficulty: CodingDifficulty
  tags: string[]
  constraintsText?: string
  examples: ProblemExample[]
  companies: string[]
  source: ProblemSource
  leetcodeSlug?: string
}

// --- Code execution (Track B) ---

export type Language = 'javascript' | 'python' | 'typescript' | 'java'

export interface CodeRunRequest {
  problemId?: string
  language: Language
  code: string
}

export interface CodeRunResponse {
  stdout: string
  stderr: string
  exitCode: number | null
  executionMs: number | null
  timedOut: boolean
  submissionId: string
  language: string
  error: string | null
}

// --- AI code review & hints (Track C) ---

export interface CodeReviewRequest {
  /** Linked problem ID. Omit when using problemStatement. */
  problemId?: string
  /** Pasted problem statement (used when problemId is absent). */
  problemStatement?: string
  language: Language
  code: string
  userNotes?: string
}

export interface CodeReviewResponse {
  feedback: string
  timeComplexity: string
  spaceComplexity: string
  suggestions: string[]
  improvedCode: string | null
  isCorrect: boolean
}

export interface CodeHintRequest {
  /** Linked problem ID. Omit when using problemStatement. */
  problemId?: string
  /** Pasted problem statement (used when problemId is absent). */
  problemStatement?: string
  language: Language
  code: string
}

export interface CodeHintResponse {
  hint: string
  hintLevel: number
  approachKeyword: string | null
}
