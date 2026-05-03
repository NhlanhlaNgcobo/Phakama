'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { ChangeEvent, FormEvent, Suspense, useEffect, useMemo, useState } from 'react'
import { RESUME_TEMPLATE_OPTIONS, type ResumeTemplate } from '@/lib/resume-templates'

type BuilderResume = {
  name: string
  title: string
  contact: string
  linkedin: string
  summary: string
  experience: Array<{ title: string; company: string; dates: string; bullets: string[] }>
  skills: Array<{ category: string; items: string }>
  education: Array<{ degree: string; institution: string; year: string }>
  certifications: string[]
  languages: string[]
  additional: string
}

const builderQuestions = [
  ['q1_name', 'Full name'],
  ['q3_contact', 'Contact details'],
  ['q5_target_role', 'Target role'],
  ['q6_industry', 'Target industry'],
  ['q7_recent_job', 'Most recent role'],
  ['q8_dates', 'Role dates'],
  ['q9_duties', 'Core responsibilities'],
  ['q10_achievements', 'Achievements'],
  ['q12_education', 'Highest education'],
  ['q13_institution', 'Institution and year'],
  ['q15_hard_skills', 'Hard skills'],
] as const

function OnboardingPageContent() {
  const searchParams = useSearchParams()
  const initialPath = useMemo(() => {
    const path = searchParams.get('path')
    return path === 'upload' || path === 'build' ? path : null
  }, [searchParams])

  const [path, setPath] = useState<'upload' | 'build' | null>(initialPath)

  useEffect(() => {
    setPath(initialPath)
  }, [initialPath])

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <section className="glass-panel rounded-[32px] px-8 py-9">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--brand-blue)]">Onboarding</p>
              <h1 className="mt-3 text-4xl font-semibold text-[var(--foreground)]">Set up one base CV and keep every future generation job consistent.</h1>
              <p className="mt-4 text-base leading-8 text-[var(--muted-foreground)]">
                Start with the workflow that suits you best. Upload an existing CV for extraction, or build a structured draft through guided prompts.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['Step 1', 'Choose upload or build'],
                ['Step 2', 'Review your saved base CV'],
                ['Step 3', 'Move into generation jobs'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-3xl border border-[var(--border)] bg-white px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">{label}</p>
                  <p className="mt-2 text-sm font-medium text-[var(--foreground)]">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {!path ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <button className="glass-panel rounded-[32px] px-8 py-8 text-left transition hover:-translate-y-0.5" onClick={() => setPath('upload')} type="button">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Upload workflow</p>
              <h2 className="mt-3 text-3xl font-semibold text-[var(--foreground)]">I already have a CV</h2>
              <p className="mt-4 text-sm leading-7 text-[var(--muted-foreground)]">
                Upload a PDF or DOCX, review the extracted text, and save one base CV for every future application pack.
              </p>
            </button>
            <button className="glass-panel rounded-[32px] px-8 py-8 text-left transition hover:-translate-y-0.5" onClick={() => setPath('build')} type="button">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Builder workflow</p>
              <h2 className="mt-3 text-3xl font-semibold text-[var(--foreground)]">Build a structured CV draft</h2>
              <p className="mt-4 text-sm leading-7 text-[var(--muted-foreground)]">
                Answer the core questions once and save a guided draft that becomes your base CV inside Zivuse.
              </p>
            </button>
          </div>
        ) : path === 'upload' ? (
          <UploadCvView onBack={() => setPath(null)} />
        ) : (
          <BuildCvView onBack={() => setPath(null)} />
        )}
      </div>
    </div>
  )
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen px-6 py-12 text-center text-[var(--muted-foreground)]">Loading onboarding...</div>}>
      <OnboardingPageContent />
    </Suspense>
  )
}

function UploadCvView({ onBack }: { onBack: () => void }) {
  const router = useRouter()
  const [fileName, setFileName] = useState('')
  const [text, setText] = useState('')
  const [templateId, setTemplateId] = useState<ResumeTemplate>('modern')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'extracting' | 'preview' | 'saving'>('idle')

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    setStatus('extracting')
    setError(null)
    setFileName(file.name)

    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await fetch('/api/extract-cv', {
        method: 'POST',
        body: formData,
      })
      const data = (await response.json()) as { error?: string; text?: string }
      if (!response.ok || !data.text) {
        throw new Error(data.error || 'Unable to extract CV text.')
      }
      setText(data.text)
      setStatus('preview')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed.')
      setStatus('idle')
    }
  }

  async function handleSave() {
    setStatus('saving')
    setError(null)

    try {
      const response = await fetch('/api/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: 'upload',
          templateId,
          rawText: text,
          structuredData: null,
        }),
      })
      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        throw new Error(data.error || 'Unable to save CV.')
      }
      router.push('/dashboard')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Save failed.')
      setStatus('preview')
    }
  }

  return (
    <div className="glass-panel rounded-[32px] px-8 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Upload</p>
          <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Upload your base CV</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">Accepted formats: PDF and DOCX, up to 10MB. Review the extracted text before you save it.</p>
        </div>
        <button className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-2 text-sm font-medium text-[var(--foreground)]" onClick={onBack} type="button">
          Back
        </button>
      </div>

      <div className="mt-8 rounded-[28px] border border-dashed border-[var(--border-strong)] bg-white px-6 py-8">
        <input accept=".pdf,.docx" className="block w-full text-sm text-[var(--muted-foreground)]" onChange={handleFile} type="file" />
        {status === 'extracting' ? <p className="mt-4 text-sm text-[var(--muted-foreground)]">Extracting text from {fileName}...</p> : null}
      </div>

      <label className="mt-6 block text-sm font-medium text-[var(--foreground)]">
        Resume template
        <select
          className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)]"
          onChange={(event) => setTemplateId(event.target.value as ResumeTemplate)}
          value={templateId}
        >
          {RESUME_TEMPLATE_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name} - {option.description}
            </option>
          ))}
        </select>
      </label>

      {error ? <p className="mt-5 rounded-2xl bg-[var(--error-soft)] px-4 py-3 text-sm text-[var(--error)]">{error}</p> : null}

      {status === 'preview' || status === 'saving' ? (
        <div className="mt-6 space-y-4">
          <textarea
            className="min-h-[24rem] w-full rounded-[28px] border border-[var(--border)] bg-white px-5 py-4 text-sm leading-7 text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)]"
            onChange={(event) => setText(event.target.value)}
            value={text}
          />
          <div className="flex justify-end">
            <button className="rounded-full bg-[var(--brand-ink)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={status === 'saving'} onClick={handleSave} type="button">
              {status === 'saving' ? 'Saving base CV...' : 'Save base CV'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function BuildCvView({ onBack }: { onBack: () => void }) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [templateId, setTemplateId] = useState<ResumeTemplate>('modern')
  const [resume, setResume] = useState<BuilderResume | null>(null)
  const [status, setStatus] = useState<'editing' | 'preview' | 'saving'>('editing')
  const [error, setError] = useState<string | null>(null)

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    try {
      const response = await fetch('/api/build-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      const data = (await response.json()) as { error?: string; resume?: BuilderResume }
      if (!response.ok || !data.resume) {
        throw new Error(data.error || 'Unable to build CV draft.')
      }
      setResume(data.resume)
      setStatus('preview')
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : 'Build failed.')
    }
  }

  async function handleSave() {
    if (!resume) {
      return
    }

    setStatus('saving')
    setError(null)
    try {
      const response = await fetch('/api/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: 'builder',
          templateId,
          rawText: JSON.stringify(resume, null, 2),
          structuredData: resume,
        }),
      })
      const data = (await response.json()) as { error?: string }
      if (!response.ok) {
        throw new Error(data.error || 'Unable to save CV.')
      }
      router.push('/dashboard')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Save failed.')
      setStatus('preview')
    }
  }

  if (status === 'preview' || status === 'saving') {
    return (
      <div className="glass-panel rounded-[32px] px-8 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Preview</p>
            <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Review your base CV draft</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">This saved version becomes the source of truth for future generation jobs.</p>
          </div>
          <button className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-2 text-sm font-medium text-[var(--foreground)]" onClick={onBack} type="button">
            Back
          </button>
        </div>

        {error ? <p className="mt-5 rounded-2xl bg-[var(--error-soft)] px-4 py-3 text-sm text-[var(--error)]">{error}</p> : null}

        <pre className="mt-6 max-h-[34rem] overflow-auto rounded-[28px] border border-[var(--border)] bg-[var(--brand-ink)] p-5 text-sm leading-7 text-white">{JSON.stringify(resume, null, 2)}</pre>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-3 text-sm font-medium text-[var(--foreground)]" onClick={() => setStatus('editing')} type="button">
            Edit answers
          </button>
          <button className="rounded-full bg-[var(--brand-ink)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={status === 'saving'} onClick={handleSave} type="button">
            {status === 'saving' ? 'Saving base CV...' : 'Save base CV'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <form className="glass-panel rounded-[32px] px-8 py-8" onSubmit={handleGenerate}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Builder</p>
          <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Build your base CV</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">Provide the essentials now. You can refine profile details later from your account workspace.</p>
        </div>
        <button className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-2 text-sm font-medium text-[var(--foreground)]" onClick={onBack} type="button">
          Back
        </button>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {builderQuestions.map(([key, label]) => (
          <label key={key} className="block text-sm font-medium text-[var(--foreground)]">
            {label}
            <input
              className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)]"
              onChange={(event) => setAnswers((current) => ({ ...current, [key]: event.target.value }))}
              required
              value={answers[key] || ''}
            />
          </label>
        ))}
      </div>

      <label className="mt-6 block text-sm font-medium text-[var(--foreground)]">
        Resume template
        <select
          className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)]"
          onChange={(event) => setTemplateId(event.target.value as ResumeTemplate)}
          value={templateId}
        >
          {RESUME_TEMPLATE_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name} - {option.description}
            </option>
          ))}
        </select>
      </label>

      {error ? <p className="mt-5 rounded-2xl bg-[var(--error-soft)] px-4 py-3 text-sm text-[var(--error)]">{error}</p> : null}

      <div className="mt-6 flex justify-end">
        <button className="rounded-full bg-[var(--brand-ink)] px-5 py-3 text-sm font-semibold text-white" type="submit">
          Build CV draft
        </button>
      </div>
    </form>
  )
}
