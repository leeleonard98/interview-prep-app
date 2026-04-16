'use client'

import type { CodeReviewResponse, CodeHintResponse } from '@/lib/types/coding'

type Props =
  | { type: 'review'; data: CodeReviewResponse }
  | { type: 'hint'; data: CodeHintResponse }
  | { type: 'none' }

export function AIFeedbackPanel(props: Props) {
  if (props.type === 'none') {
    return (
      <div className="p-4 text-muted-foreground text-sm">
        Get AI feedback on your code using the buttons above.
      </div>
    )
  }

  if (props.type === 'hint') {
    const { hint, approachKeyword } = props.data
    return (
      <div className="p-4 space-y-3">
        <p className="text-sm font-medium text-foreground">Hint</p>
        <p className="text-sm text-foreground">{hint}</p>
        {approachKeyword && (
          <p className="text-xs text-muted-foreground">
            Approach keyword:{' '}
            <span className="font-mono bg-muted px-1 rounded">{approachKeyword}</span>
          </p>
        )}
      </div>
    )
  }

  // review
  const { feedback, timeComplexity, spaceComplexity, suggestions, improvedCode, isCorrect } =
    props.data
  return (
    <div className="p-4 space-y-4 text-sm overflow-y-auto">
      {/* Verdict */}
      <div
        className={`text-xs font-medium px-2 py-1 rounded inline-block ${
          isCorrect
            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400'
        }`}
      >
        {isCorrect ? 'Correct approach' : 'Needs work'}
      </div>
      {/* Feedback */}
      <p className="text-foreground">{feedback}</p>
      {/* Complexity */}
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span>
          Time: <span className="font-mono text-foreground">{timeComplexity}</span>
        </span>
        <span>
          Space: <span className="font-mono text-foreground">{spaceComplexity}</span>
        </span>
      </div>
      {/* Suggestions */}
      {suggestions?.length > 0 && (
        <div>
          <p className="font-medium mb-1">Suggestions</p>
          <ul className="space-y-1 list-disc list-inside text-muted-foreground">
            {suggestions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}
      {/* Improved code */}
      {improvedCode && (
        <details>
          <summary className="cursor-pointer font-medium">Show optimized solution</summary>
          <pre className="mt-2 p-3 bg-muted rounded text-xs font-mono overflow-x-auto">
            {improvedCode}
          </pre>
        </details>
      )}
    </div>
  )
}
