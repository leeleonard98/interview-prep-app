import { create } from 'zustand'
import type { Question } from '@/lib/types/question'

export interface PracticeAnswer {
  questionId: string
  answerText: string
  score?: number
}

interface PracticeSession {
  questions: string[]
  questionData: Record<string, Question>
  currentIndex: number
  answers: PracticeAnswer[]
  startedAt: number
  sessionComplete: boolean
}

interface UIStore {
  sidebarCollapsed: boolean
  setSidebarCollapsed: (v: boolean) => void
  toggleSidebar: () => void
  practiceSession: PracticeSession | null
  startPracticeSession: (questionIds: string[], questionData: Question[]) => void
  submitPracticeAnswer: (answer: PracticeAnswer) => void
  advancePracticeSession: () => void
  completePracticeSession: () => void
  endPracticeSession: () => void
}

export const useUIStore = create<UIStore>((set) => ({
  sidebarCollapsed: false,
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  practiceSession: null,
  startPracticeSession: (questionIds, questionData) =>
    set({
      practiceSession: {
        questions: questionIds,
        questionData: Object.fromEntries(questionData.map((q) => [q.id, q])),
        currentIndex: 0,
        answers: [],
        startedAt: Date.now(),
        sessionComplete: false,
      },
    }),
  submitPracticeAnswer: (answer) =>
    set((s) => ({
      practiceSession: s.practiceSession
        ? { ...s.practiceSession, answers: [...s.practiceSession.answers, answer] }
        : null,
    })),
  advancePracticeSession: () =>
    set((s) => ({
      practiceSession: s.practiceSession
        ? { ...s.practiceSession, currentIndex: s.practiceSession.currentIndex + 1 }
        : null,
    })),
  completePracticeSession: () =>
    set((s) => ({
      practiceSession: s.practiceSession
        ? { ...s.practiceSession, sessionComplete: true }
        : null,
    })),
  endPracticeSession: () => set({ practiceSession: null }),
}))
