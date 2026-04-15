export type QuestionType = 'BEHAVIORAL' | 'TECHNICAL' | 'SYSTEM_DESIGN' | 'DOMAIN'
export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD'
export type QuestionSource = 'USER_SUBMITTED' | 'AI_GENERATED'

export interface Question {
  id: string
  company: string
  applicationId?: string
  questionText: string
  answerText?: string
  type: QuestionType
  difficulty: QuestionDifficulty
  source: QuestionSource
  isPublic: boolean
  createdAt: string
}

export interface CreateQuestionPayload {
  company: string
  applicationId?: string
  questionText: string
  answerText?: string
  type: QuestionType
  difficulty: QuestionDifficulty
}

export interface GenerateQuestionsPayload {
  company: string
  applicationId?: string
  category: string
  count: number
}

export interface GradeAnswerResponse {
  questionId: number
  score: number
  verdict: string
  strengths: string[]
  improvements: string[]
  modelAnswer: { text: string; keyPoints: string[] }
  starBreakdown: {
    situation: string
    task: string
    action: string
    result: string
  } | null
}
