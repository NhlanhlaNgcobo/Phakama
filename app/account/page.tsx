'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { GenerationRecord, ResumeRecord, UserProfile } from '@/lib/domain'
import { getGenerationStatusLabel } from '@/lib/generation-status'
import { getResumeTemplateName } from '@/lib/resume-templates'

type AccountPayload = {
  profile: UserProfile
  resume: ResumeRecord | null
  generations: GenerationRecord[]
}

function SummaryCard({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <div className="rounded-3xl border border-[var(--border)] bg-white px-5 py-5 dark:bg-[var(--card)]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-[var(--foreground)]">{value}</p>
      <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">{helper}</p>
    </div>
  )
}

export default function AccountPage() {
  const [payload, setPayload] = useState<AccountPayload | null>(null)
  const [fullName, setFullName] = useState('')
  const [locationPreference, setLocationPreference] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    const response = await fetch('/api/me')
    const data = (await response.json()) as AccountPayload & { error?: string }
    if (!response.ok) {
      setError(data.error || 'Unable to load account.')
      return
    }
    setPayload(data)
    setFullName(data.profile.fullName)
    setLocationPreference(data.profile.locationPreference || '')
  }

  useEffect(() => {
    void load()
  }, [])

  async function saveProfile() {
    setStatus('saving')
    setError(null)
    setMessage(null)
    const response = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName,
        locationPreference: locationPreference || null,
      }),
    })
    const data = (await response.json()) as { error?: string; profile?: UserProfile }
    if (!response.ok || !data.profile) {
      setError(data.error || 'Unable to save profile.')
      setStatus('idle')
      return
    }
    setPayload((current) => (current ? { ...current, profile: data.profile! } : current))
    setMessage('Profile saved.')
    setStatus('idle')
  }

  async function cancelPlan() {
    const response = await fetch('/api/payfast/cancel', { method: 'POST' })
    const data = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(data.error || 'Unable to cancel plan.')
      return
    }
    await load()
    setMessage('Plan downgraded to free.')
  }

  if (!payload) {
    return <div className="min-h-screen px-6 py-16 text-center text-[var(--muted-foreground)]">{error || 'Loading account...'}</div>
  }

  const totalJobs = payload.generations.reduce((count, generation) => count + generation.jobs.length, 0)
  const totalSources = new Set(payload.generations.flatMap((generation) => generation.jobs.map((job) => job.sourcePlatform))).size
  const readyGenerations = payload.generations.filter((generation) => generation.status === 'complete').length
  const nextStepMessage = payload.resume
    ? 'Your base CV is in place. The next useful move is to queue a new application workspace from the dashboard.'
    : 'Your base CV is still missing. Complete onboarding once, then every future generation stays much easier to manage.'

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="glass-panel flex flex-col gap-5 rounded-[32px] px-8 py-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--brand-blue)]">Account workspace</p>
            <h1 className="mt-3 text-4xl font-semibold text-[var(--foreground)]">Manage profile details, plan usage, and matched job history.</h1>
            <p className="mt-4 text-base leading-8 text-[var(--muted-foreground)]">
              Keep your settings, billing state, document defaults, and application workspaces aligned in one place.
            </p>
            <p className="mt-3 text-sm leading-7 text-[var(--foreground)]">{nextStepMessage}</p>
          </div>
          <Link className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-3 text-sm font-medium text-[var(--foreground)] dark:bg-[var(--card)]" href="/dashboard">
            Back to dashboard
          </Link>
        </header>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Current plan" value={payload.profile.plan} helper={payload.profile.billingStatus === 'active' ? 'Billing is active and your usage is unlocked.' : 'You are currently on the base access tier.'} />
          <SummaryCard label="Usage this cycle" value={`${payload.profile.generationsUsed} / ${payload.profile.generationsLimit}`} helper="Track how many workspaces you have already used this cycle." />
          <SummaryCard label="Matched jobs" value={`${totalJobs}`} helper="Every matched role from your saved application workspaces lives here." />
          <SummaryCard label="Ready workspaces" value={`${readyGenerations}`} helper={`Spanning ${totalSources} sources across your saved history.`} />
        </section>

        <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <section className="glass-panel rounded-[32px] px-8 py-8">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Profile</p>
            <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Profile basics</h2>
            <div className="mt-7 space-y-4">
              <label className="block text-sm font-medium text-[var(--foreground)]">
                Full name
                <input
                  className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)] dark:bg-[var(--card)]"
                  onChange={(event) => setFullName(event.target.value)}
                  value={fullName}
                />
              </label>
              <label className="block text-sm font-medium text-[var(--foreground)]">
                Location preference
                <input
                  className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)] dark:bg-[var(--card)]"
                  onChange={(event) => setLocationPreference(event.target.value)}
                  value={locationPreference}
                />
              </label>
              <label className="block text-sm font-medium text-[var(--foreground)]">
                Email
                <input className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3 text-sm text-[var(--muted-foreground)]" disabled value={payload.profile.email} />
              </label>

              {message ? <p className="rounded-2xl bg-[var(--brand-success-soft)] px-4 py-3 text-sm text-[var(--brand-success)]">{message}</p> : null}
              {error ? <p className="rounded-2xl bg-[var(--error-soft)] px-4 py-3 text-sm text-[var(--error)]">{error}</p> : null}

              <button className="rounded-full bg-[var(--brand-ink)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60" disabled={status === 'saving'} onClick={saveProfile} type="button">
                {status === 'saving' ? 'Saving profile...' : 'Save profile'}
              </button>
            </div>
          </section>

          <section className="glass-panel rounded-[32px] px-8 py-8">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Billing</p>
            <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Plan, usage, and activity</h2>
            <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">Zivuse uses PayFast for billing and keeps your job-matching activity visible alongside your generation history.</p>

            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-[var(--border)] bg-white px-5 py-5 dark:bg-[var(--card)]">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">Billing status</p>
                <p className="mt-3 text-2xl font-semibold capitalize text-[var(--foreground)]">{payload.profile.billingStatus}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">Your plan changes and access state stay visible here so there are no surprises.</p>
              </div>
              <div className="rounded-3xl border border-[var(--border)] bg-white px-5 py-5 dark:bg-[var(--card)]">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">Platforms seen</p>
                <p className="mt-3 text-2xl font-semibold text-[var(--foreground)]">{totalSources}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted-foreground)]">A quick read on how widely your recent workspaces have searched.</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link className="rounded-full bg-[var(--brand-ink)] px-5 py-3 text-sm font-semibold text-white" href="/pricing">
                Change plan
              </Link>
              {payload.profile.plan !== 'free' ? (
                <button className="rounded-full border border-[var(--border-strong)] bg-white px-5 py-3 text-sm font-medium text-[var(--foreground)] dark:bg-[var(--card)]" onClick={cancelPlan} type="button">
                  Downgrade to free
                </button>
              ) : null}
            </div>
          </section>
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="glass-panel rounded-[32px] px-8 py-8">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Base CV</p>
            <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Saved source document</h2>
            {payload.resume ? (
              <>
                <div className="mt-4 rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--muted-foreground)] dark:bg-[var(--card)]">
                  Template: <span className="font-semibold text-[var(--foreground)]">{getResumeTemplateName(payload.resume.templateId)}</span>
                </div>
                <p className="mt-4 text-sm leading-7 text-[var(--muted-foreground)]">
                  This is your saved source of truth. Every future workspace starts from this version unless you update it.
                </p>
                <pre className="mt-6 max-h-[34rem] overflow-auto rounded-[28px] border border-[var(--border)] bg-[var(--brand-ink)] p-5 text-sm leading-7 text-white">{payload.resume.rawText}</pre>
              </>
            ) : (
              <div className="mt-6 rounded-[28px] border border-dashed border-[var(--border-strong)] bg-white px-5 py-5 text-sm leading-7 text-[var(--muted-foreground)] dark:bg-[var(--card)]">
                No base CV saved yet.{' '}
                <Link className="font-semibold underline" href="/onboarding">
                  Complete onboarding
                </Link>{' '}
                to unlock generation jobs.
              </div>
            )}
          </section>

          <section className="glass-panel rounded-[32px] px-8 py-8">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">History</p>
            <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Application workspaces</h2>
            <div className="mt-6 space-y-4">
              {payload.generations.length ? (
                payload.generations.map((generation) => (
                  <div key={generation.id} className="rounded-[28px] border border-[var(--border)] bg-white px-5 py-5 shadow-[0_18px_40px_rgba(15,23,42,0.05)] dark:bg-[var(--card)] dark:shadow-none">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold leading-6 text-[var(--foreground)]">{generation.requestedRoles.join(', ')}</p>
                        <p className="mt-2 text-sm leading-7 text-[var(--muted-foreground)]">{generation.progressLabel}</p>
                        <p className="mt-1 text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                          {getResumeTemplateName(generation.templateId)} template
                        </p>
                        {generation.jobs.length ? (
                          <p className="mt-1 text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                            {generation.jobs.length} jobs from {new Set(generation.jobs.map((job) => job.sourcePlatform)).size} sources
                          </p>
                        ) : null}
                      </div>
                      <span className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                        {getGenerationStatusLabel(generation.status)}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-4">
                      {generation.fileRefs?.zipDownloadUrl ? (
                        <a className="inline-flex text-sm font-semibold text-[var(--brand-blue)]" href={generation.fileRefs.zipDownloadUrl}>
                          Download latest ZIP
                        </a>
                      ) : null}
                      <Link className="inline-flex text-sm font-semibold text-[var(--brand-blue)]" href={`/generate?id=${generation.id}`}>
                        Open application hub
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[28px] border border-dashed border-[var(--border-strong)] bg-white px-5 py-5 text-sm leading-7 text-[var(--muted-foreground)] dark:bg-[var(--card)]">
                  No generation history yet. Your completed application workspaces will appear here with their job links and download actions.
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
