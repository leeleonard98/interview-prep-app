'use client'

import Editor from '@monaco-editor/react'
import type { Language } from '@/lib/types/coding'

interface Props {
  value: string
  onChange: (value: string) => void
  language: Language
  theme?: 'vs-dark' | 'light'
}

const MONACO_LANG: Record<Language, string> = {
  javascript: 'javascript',
  typescript: 'typescript',
  python: 'python',
  java: 'java',
}

export function CodeEditor({ value, onChange, language, theme = 'vs-dark' }: Props) {
  return (
    <Editor
      height="100%"
      language={MONACO_LANG[language]}
      value={value}
      theme={theme}
      onChange={(val) => onChange(val ?? '')}
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        automaticLayout: true,
        tabSize: 2,
      }}
    />
  )
}
