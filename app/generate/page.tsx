'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import type { GenerationRecord } from '@/lib/domain'
import { getGenerationStatusLabel } from '@/lib/generation-status'
import { getResumeTemplateName } from '@/lib/resume-templates'

function StatCard({ label, value, tone = 'text-[var(--foreground)]' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="glass-panel rounded-[28px] px-5 py-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">{label}</p>
      <p className={`mt-3 text-lg font-semibold leading-7 ${tone}`}>{value}</p>
    </div>
  )
}

function GeneratePageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const generationId = searchParams.get('id')
  const [generation, setGeneration] = useState<GenerationRecord | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!generationId) {
      setError('Missing generation id.')
      return
    }

    let interval: ReturnType<typeof setInterval> | null = null

    async function poll() {
      const response = await fetch(`/api/generations/${generationId}`)
      const payload = (await response.json()) as { error?: string; generation?: GenerationRecord }
      if (!response.ok || !payload.generation) {
        setError(payload.error || 'Unable to load generation.')
        return
      }

      setGeneration(payload.generation)
      if (payload.generation.status === 'complete' || payload.generation.status === 'failed') {
        if (interval) {
          clearInterval(interval)
        }
      }
    }

    void poll()
    interval = setInterval(() => {
      void poll()
    }, 2500)

    return () => {
      if (interval) {
        clearInterval(interval)
      }
    }
  }, [generationId])

  if (error) {
    return (
      <div className="min-h-screen px-6 py-16">
        <div className="mx-auto max-w-3xl rounded-[32px] border border-[var(--border)] bg-white px-8 py-10 text-center shadow-[var(--shadow-soft)] dark:bg-[var(--card)]">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[var(--error)]">Generation status</p>
          <h1 className="mt-3 text-3xl font-semibold text-[var(--foreground)]">{error}</h1>
          <button className="mt-6 rounded-full bg-[var(--brand-ink)] px-5 py-3 text-sm font-semibold text-white" onClick={() => router.push('/dashboard')} type="button">
            Back to dashboard
          </button>
        </div>
      </div>
    )
  }

  if (!generation) {
    return <div className="min-h-screen px-6 py-16 text-center text-[var(--muted-foreground)]">Loading generation...</div>
  }

  const currentGeneration = generation
  const sourceCount = new Set(currentGeneration.jobs.map((job) => job.sourcePlatform)).size
  const providerLabel =
    currentGeneration.jobSearchMeta && sourceCount
      ? `${sourceCount} live sources`
      : currentGeneration.jobSearchMeta
        ? `${currentGeneration.jobSearchMeta.providersSucceeded.length} providers`
        : 'Waiting for search results'
  const progressTone =
    currentGeneration.status === 'failed'
      ? 'text-[var(--error)]'
      : currentGeneration.status === 'complete'
        ? 'text-[var(--brand-success)]'
        : 'text-[var(--brand-blue)]'

  function getApplyStateLabel(value: string) {
    return value
      .split('_')
      .map((item) => item.charAt(0).toUpperCase() + item.slice(1))
      .join(' ')
  }

  function documentForRole(roleKey: string) {
    return currentGeneration.documentMap.find((item) => item.roleKey === roleKey)
  }

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="glass-panel rounded-[32px] px-6 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Generation status</p>
              <h1 className="text-4xl font-semibold text-[var(--foreground)]">
                {currentGeneration.status === 'complete' ? 'Your application workspace is ready.' : 'Your application workspace is in progress.'}
              </h1>
              <p className="mt-3 text-base leading-8 text-[var(--muted-foreground)]">{currentGeneration.progressLabel}</p>
            </div>
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <span className="rounded-full bg-[var(--surface-subtle)] px-4 py-2 text-sm font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                {getGenerationStatusLabel(currentGeneration.status)}
              </span>
              <p className={`text-sm font-medium ${progressTone}`}>{currentGeneration.progressPct}% complete</p>
            </div>
          </div>

          <div className="mt-7 h-3 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div className="h-full rounded-full bg-[var(--brand-success)] transition-all" style={{ width: `${currentGeneration.progressPct}%` }} />
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Roles queued" value={`${currentGeneration.requestedRoles.length}`} />
            <StatCard label="Apply-ready docs" value={`${currentGeneration.stats?.resumeCount || 0} resume sets`} />
            <StatCard label="Matched jobs" value={`${currentGeneration.stats?.jobCount || 0}`} tone="text-[var(--brand-success)]" />
            <StatCard label="Search coverage" value={providerLabel} />
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <div className="glass-panel rounded-[28px] px-6 py-6 md:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">Roles</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {currentGeneration.requestedRoles.map((role) => (
                <span key={role} className="rounded-full border border-[var(--border)] bg-white px-3 py-2 text-sm font-semibold text-[var(--foreground)] dark:bg-[var(--card)]">
                  {role}
                </span>
              ))}
            </div>
          </div>
          <div className="glass-panel rounded-[28px] px-6 py-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">Search profile</p>
            <div className="mt-3 space-y-2 text-sm leading-7 text-[var(--foreground)]">
              <p><span className="text-[var(--muted-foreground)]">Location:</span> {currentGeneration.location}</p>
              <p><span className="text-[var(--muted-foreground)]">Model:</span> <span className="capitalize">{currentGeneration.modelTier}</span></p>
              <p><span className="text-[var(--muted-foreground)]">Template:</span> {getResumeTemplateName(currentGeneration.templateId)}</p>
            </div>
          </div>
          <div className="glass-panel rounded-[28px] px-6 py-6 md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">Resume template</p>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--muted-foreground)]">
              {getResumeTemplateName(currentGeneration.templateId)} keeps every matched resume consistent across this workspace, so you can move from review to apply without rethinking the format each time.
            </p>
          </div>
        </section>

        {currentGeneration.status === 'failed' ? (
          <section className="rounded-[32px] border border-[var(--error-soft)] bg-[var(--error-soft)] px-8 py-7">
            <p className="text-lg font-semibold text-[var(--error)]">Generation failed</p>
            <p className="mt-3 text-sm leading-7 text-[var(--error)]">{currentGeneration.error}</p>
          </section>
        ) : null}

        {currentGeneration.fileRefs ? (
          <section className="rounded-[32px] border border-[var(--brand-success-soft)] bg-[var(--brand-success-soft)] px-6 py-6 sm:px-8 sm:py-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl">
                <p className="text-lg font-semibold text-[var(--brand-success)]">Application pack ready</p>
                <p className="mt-3 text-sm leading-7 text-[var(--brand-success)]">
                  {currentGeneration.stats?.resumeCount || 0} resumes, {currentGeneration.stats?.coverLetterCount || 0} cover letters, {currentGeneration.stats?.jobCount || 0} matched jobs.
                </p>
                <p className="mt-2 text-sm leading-7 text-[var(--brand-success)]">
                  Download the full pack if you want everything together, or apply role by role from the workspace below.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a className="inline-flex rounded-full bg-[var(--brand-ink)] px-5 py-3 text-sm font-semibold text-white" href={currentGeneration.fileRefs.zipDownloadUrl}>
                  Download ZIP
                </a>
                <Link className="inline-flex rounded-full border border-[var(--brand-success)] px-5 py-3 text-sm font-semibold text-[var(--brand-success)]" href="/dashboard">
                  Queue another workspace
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        <section className="glass-panel rounded-[32px] px-6 py-6 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Application hub</p>
              <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Matched jobs and apply links</h2>
              <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">
                Review each matched job, open the destination platform, and use the prepared resume and cover letter that best fit the role.
              </p>
            </div>
            {currentGeneration.jobSearchMeta ? (
              <div className="rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--muted-foreground)] dark:bg-[var(--card)]">
                {currentGeneration.jobSearchMeta.dedupedCount} roles surfaced across {sourceCount || currentGeneration.jobSearchMeta.providersSucceeded.length} sources
              </div>
            ) : null}
          </div>

          <div className="mt-6 space-y-4">
            {currentGeneration.jobs.length ? (
              currentGeneration.jobs.map((job) => {
                const docs = documentForRole(job.documentRoleKey)
                return (
                  <div key={job.id} className="rounded-[28px] border border-[var(--border)] bg-white px-5 py-5 shadow-[0_18px_40px_rgba(15,23,42,0.05)] dark:bg-[var(--card)] dark:shadow-none">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                            {job.sourcePlatform}
                          </span>
                          <span className="rounded-full bg-[var(--brand-success-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-success)]">
                            {getApplyStateLabel(job.applyState)}
                          </span>
                          <span className="rounded-full border border-[var(--border)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                            Relevance {job.relevanceScore}
                          </span>
                        </div>
                        <h3 className="mt-3 text-xl font-semibold text-[var(--foreground)]">{job.job_title}</h3>
                        <p className="mt-2 text-sm leading-7 text-[var(--muted-foreground)]">
                          {job.company_name} | {job.location} | matched to {job.matchedRole}
                        </p>
                        <p className="mt-3 text-sm leading-7 text-[var(--foreground)]">
                          {job.description_snippet || 'Open the apply link to review the full listing on the destination platform.'}
                        </p>
                        {docs ? (
                          <p className="mt-3 text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                            Prepared with the {docs.roleLabel} document pair
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-col gap-3 lg:min-w-[240px]">
                        <a className="rounded-full bg-[var(--brand-ink)] px-4 py-3 text-center text-sm font-semibold text-white" href={job.apply_link} rel="noreferrer" target="_blank">
                          Open apply link
                        </a>
                        {docs ? (
                          <>
                            <a className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-3 text-center text-sm font-semibold text-[var(--foreground)] dark:bg-[var(--card)]" href={docs.resume.downloadUrl}>
                              Download matched resume
                            </a>
                            <a className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-3 text-center text-sm font-semibold text-[var(--foreground)] dark:bg-[var(--card)]" href={docs.coverLetter.downloadUrl}>
                              Download matched cover letter
                            </a>
                          </>
                        ) : (
                          <p className="text-sm leading-6 text-[var(--muted-foreground)]">
                            A document pair is not attached to this job yet.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="rounded-[28px] border border-dashed border-[var(--border-strong)] bg-white px-5 py-5 text-sm leading-7 text-[var(--muted-foreground)] dark:bg-[var(--card)]">
                We have not found matched jobs yet. If provider data is limited right now, your download pack can still contain the tailored documents so you can keep moving.
              </div>
            )}
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-3 text-sm font-semibold text-[var(--foreground)] dark:bg-[var(--card)]" href="/dashboard">
            Back to dashboard
          </Link>
          <Link className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-3 text-sm font-semibold text-[var(--foreground)] dark:bg-[var(--card)]" href="/account">
            Open account
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function GeneratePage() {
  return (
    <Suspense fallback={<div className="min-h-screen px-6 py-16 text-center text-[var(--muted-foreground)]">Loading generation...</div>}>
      <GeneratePageContent />
    </Suspense>
  )
}
