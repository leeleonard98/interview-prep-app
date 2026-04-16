import type { CodeRunResponse } from '@/lib/types/coding'

interface Props {
  result: CodeRunResponse | null
  isRunning: boolean
}

export function ExecutionOutput({ result, isRunning }: Props) {
  if (isRunning) {
    return (
      <div className="flex items-center gap-2 p-4 text-muted-foreground text-sm">
        <span className="inline-block animate-spin">&#x27F3;</span> Running...
      </div>
    )
  }

  if (!result) {
    return (
      <div className="p-4 text-muted-foreground text-sm">
        Run your code to see output here.
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Timed-out banner */}
      {result.timedOut && (
        <div className="px-4 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 text-sm font-medium">
          Execution timed out (5s limit)
        </div>
      )}

      {/* Error banner (execution could not start) */}
      {result.error && (
        <div className="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 text-sm font-medium">
          {result.error}
        </div>
      )}

      {/* Exit code badge + output */}
      <div className="p-4 flex-1">
        {result.exitCode !== null && result.exitCode !== 0 && !result.timedOut && (
          <div className="mb-2">
            <span className="inline-block rounded bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 text-xs font-medium px-2 py-0.5">
              Exit code: {result.exitCode}
            </span>
          </div>
        )}

        {/* Standard output */}
        {result.stdout && (
          <pre className="whitespace-pre-wrap break-words text-sm font-mono text-foreground leading-relaxed">
            {result.stdout}
          </pre>
        )}

        {/* Stderr -- only shown if not merged into stdout */}
        {result.stderr && (
          <pre className="whitespace-pre-wrap break-words text-sm font-mono text-red-600 dark:text-red-400 mt-2 leading-relaxed">
            {result.stderr}
          </pre>
        )}

        {/* No output at all */}
        {!result.stdout && !result.stderr && !result.error && !result.timedOut && (
          <p className="text-muted-foreground text-sm">No output.</p>
        )}
      </div>

      {/* Execution time footer */}
      {result.executionMs !== null && (
        <div className="px-4 py-2 border-t border-border text-xs text-muted-foreground">
          Completed in {result.executionMs}ms
        </div>
      )}
    </div>
  )
}
