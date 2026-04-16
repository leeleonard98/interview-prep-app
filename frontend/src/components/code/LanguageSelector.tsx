'use client'

import type { Language } from '@/lib/types/coding'

const LANGUAGES: { value: Language; label: string; supported: boolean }[] = [
  { value: 'javascript', label: 'JavaScript', supported: true },
  { value: 'python', label: 'Python', supported: true },
  { value: 'typescript', label: 'TypeScript', supported: true },
  { value: 'java', label: 'Java (view only)', supported: false },
]

interface Props {
  value: Language
  onChange: (lang: Language) => void
}

export function LanguageSelector({ value, onChange }: Props) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as Language)}
      className="text-sm bg-card border border-border rounded px-2 py-1 text-foreground"
    >
      {LANGUAGES.map((l) => (
        <option key={l.value} value={l.value}>
          {l.label}
        </option>
      ))}
    </select>
  )
}
