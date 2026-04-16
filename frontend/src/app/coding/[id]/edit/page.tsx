'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import AppShell from '@/components/layout/AppShell'
import PageHeader from '@/components/layout/PageHeader'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Trash2 } from 'lucide-react'
import { useCodingProblem, useUpdateCodingProblem } from '@/lib/hooks/useCodingProblems'
import type {
  CodingDifficulty,
  ProblemSource,
  ProblemExample,
  CreateCodingProblemPayload,
} from '@/lib/types/coding'

const DIFFICULTIES: CodingDifficulty[] = ['EASY', 'MEDIUM', 'HARD']
const SOURCES: ProblemSource[] = ['CUSTOM', 'LEETCODE']

function emptyExample(): ProblemExample {
  return { input: '', output: '', explanation: '' }
}

export default function EditCodingProblemPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const id = params.id

  const { data: problem, isLoading, isError } = useCodingProblem(id)
  const updateProblem = useUpdateCodingProblem(id)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [difficulty, setDifficulty] = useState<CodingDifficulty>('MEDIUM')
  const [tagsInput, setTagsInput] = useState('')
  const [constraintsText, setConstraintsText] = useState('')
  const [examples, setExamples] = useState<ProblemExample[]>([emptyExample()])
  const [companiesInput, setCompaniesInput] = useState('')
  const [source, setSource] = useState<ProblemSource>('CUSTOM')
  const [leetcodeSlug, setLeetcodeSlug] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    if (problem && !initialized) {
      setTitle(problem.title)
      setDescription(problem.description)
      setDifficulty(problem.difficulty)
      setTagsInput(problem.tags.join(', '))
      setConstraintsText(problem.constraintsText ?? '')
      setExamples(problem.examples.length > 0 ? problem.examples : [emptyExample()])
      setCompaniesInput(problem.companies.join(', '))
      setSource(problem.source)
      setLeetcodeSlug(problem.leetcodeSlug ?? '')
      setInitialized(true)
    }
  }, [problem, initialized])

  function validate(): boolean {
    const next: Record<string, string> = {}
    if (!title.trim()) next.title = 'Title is required'
    if (!description.trim()) next.description = 'Description is required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function addExample() {
    setExamples([...examples, emptyExample()])
  }

  function removeExample(index: number) {
    setExamples(examples.filter((_, i) => i !== index))
  }

  function updateExample(index: number, field: keyof ProblemExample, value: string) {
    setExamples(
      examples.map((ex, i) => (i === index ? { ...ex, [field]: value } : ex))
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!validate()) return

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    const companies = companiesInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean)
    const cleanedExamples = examples.filter(
      (ex) => ex.input.trim() || ex.output.trim()
    )

    const payload: CreateCodingProblemPayload = {
      title: title.trim(),
      description: description.trim(),
      difficulty,
      tags,
      examples: cleanedExamples,
      companies,
      source,
      ...(constraintsText.trim() && { constraintsText: constraintsText.trim() }),
      ...(source === 'LEETCODE' && leetcodeSlug.trim() && { leetcodeSlug: leetcodeSlug.trim() }),
    }

    try {
      await updateProblem.mutateAsync(payload)
      router.push('/coding')
    } catch {
      setErrors({ form: 'Something went wrong. Please try again.' })
    }
  }

  if (isLoading) {
    return (
      <AppShell>
        <PageHeader title="Edit Problem" />
        <div className="px-4 sm:px-6 py-6 space-y-4 max-w-2xl">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-8 w-32" />
        </div>
      </AppShell>
    )
  }

  if (isError || !problem) {
    return (
      <AppShell>
        <PageHeader
          title="Edit Problem"
          actions={
            <Button variant="ghost" size="sm" render={<Link href="/coding" />}>
              Back
            </Button>
          }
        />
        <div className="px-4 sm:px-6 py-16 text-center">
          <p className="text-sm text-destructive">Problem not found.</p>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <PageHeader
        title="Edit Problem"
        description={problem.title}
        actions={
          <Button variant="ghost" size="sm" render={<Link href="/coding" />}>
            Back
          </Button>
        }
      />

      <div className="px-4 sm:px-6 py-6">
        <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
          {errors.form && (
            <p className="text-sm text-destructive">{errors.form}</p>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <label htmlFor="title" className="text-sm font-medium text-foreground">
              Title *
            </label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Two Sum"
              aria-invalid={!!errors.title}
            />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label htmlFor="description" className="text-sm font-medium text-foreground">
              Description *
            </label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem..."
              rows={6}
              aria-invalid={!!errors.description}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description}</p>
            )}
          </div>

          {/* Difficulty */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Difficulty *</label>
            <Select value={difficulty} onValueChange={(val) => setDifficulty(val as CodingDifficulty)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DIFFICULTIES.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <label htmlFor="tags" className="text-sm font-medium text-foreground">
              Tags
            </label>
            <Input
              id="tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g. Array, Hash Map, Two Pointers"
            />
            <p className="text-xs text-muted-foreground">Separate with commas</p>
          </div>

          {/* Constraints */}
          <div className="space-y-1.5">
            <label htmlFor="constraints" className="text-sm font-medium text-foreground">
              Constraints
            </label>
            <Textarea
              id="constraints"
              value={constraintsText}
              onChange={(e) => setConstraintsText(e.target.value)}
              placeholder="e.g. 1 <= nums.length <= 10^4"
              rows={3}
            />
          </div>

          {/* Examples */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Examples</label>
              <Button type="button" variant="ghost" size="sm" onClick={addExample}>
                <Plus className="w-3.5 h-3.5" data-icon="inline-start" />
                Add Example
              </Button>
            </div>
            {examples.map((ex, i) => (
              <div key={i} className="rounded-lg border border-border p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Example {i + 1}
                  </span>
                  {examples.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeExample(i)}
                      className="text-muted-foreground hover:text-destructive transition-colors"
                      aria-label={`Remove example ${i + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <Input
                  value={ex.input}
                  onChange={(e) => updateExample(i, 'input', e.target.value)}
                  placeholder="Input"
                />
                <Input
                  value={ex.output}
                  onChange={(e) => updateExample(i, 'output', e.target.value)}
                  placeholder="Output"
                />
                <Input
                  value={ex.explanation ?? ''}
                  onChange={(e) => updateExample(i, 'explanation', e.target.value)}
                  placeholder="Explanation (optional)"
                />
              </div>
            ))}
          </div>

          {/* Companies */}
          <div className="space-y-1.5">
            <label htmlFor="companies" className="text-sm font-medium text-foreground">
              Companies
            </label>
            <Input
              id="companies"
              value={companiesInput}
              onChange={(e) => setCompaniesInput(e.target.value)}
              placeholder="e.g. Google, Amazon, Meta"
            />
            <p className="text-xs text-muted-foreground">Separate with commas</p>
          </div>

          {/* Source */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Source</label>
            <Select value={source} onValueChange={(val) => setSource(val as ProblemSource)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOURCES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s === 'CUSTOM' ? 'Custom' : 'LeetCode'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* LeetCode Slug (conditional) */}
          {source === 'LEETCODE' && (
            <div className="space-y-1.5">
              <label htmlFor="leetcodeSlug" className="text-sm font-medium text-foreground">
                LeetCode Slug
              </label>
              <Input
                id="leetcodeSlug"
                value={leetcodeSlug}
                onChange={(e) => setLeetcodeSlug(e.target.value)}
                placeholder="e.g. two-sum"
              />
            </div>
          )}

          {/* Submit */}
          <Button type="submit" disabled={updateProblem.isPending}>
            {updateProblem.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </div>
    </AppShell>
  )
}
