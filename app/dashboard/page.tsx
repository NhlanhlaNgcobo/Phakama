'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { BrandLogo } from '@/components/brand-logo'
import type { GenerationRecord, JobType, ModelTier, ResumeRecord, UserProfile } from '@/lib/domain'
import { firebaseClientConfigured, getFirebaseAuth } from '@/lib/firebase/client'
import { getGenerationStatusLabel } from '@/lib/generation-status'
import { RESUME_TEMPLATE_OPTIONS, getResumeTemplateName, type ResumeTemplate } from '@/lib/resume-templates'

type DashboardResponse = {
  profile: UserProfile
  resume: ResumeRecord | null
  generations: GenerationRecord[]
}

const jobTypes: JobType[] = ['remote', 'hybrid', 'permanent', 'contract', 'part-time', 'any']

export default function DashboardPage() {
  const router = useRouter()
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [roles, setRoles] = useState('Software Developer')
  const [location, setLocation] = useState('Johannesburg')
  const [jobType, setJobType] = useState<JobType>('any')
  const [modelTier, setModelTier] = useState<ModelTier>('standard')
  const [templateId, setTemplateId] = useState<ResumeTemplate>('modern')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    const response = await fetch('/api/me')
    const payload = (await response.json()) as DashboardResponse & { error?: string }
    if (!response.ok) {
      setError(payload.error || 'Unable to load dashboard.')
      setLoading(false)
      return
    }
    setData(payload)
    setLocation(payload.profile.locationPreference || 'Johannesburg')
    setTemplateId(payload.resume?.templateId || 'modern')
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [])

  async function handleLogout() {
    if (firebaseClientConfigured()) {
      await signOut(getFirebaseAuth())
    }
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/auth/login')
  }

  async function handleGenerate() {
    setSubmitting(true)
    setError(null)
    try {
      const requestedRoles = roles
        .split(/[\n,;]+/)
        .map((item) => item.trim())
        .filter(Boolean)

      if (!requestedRoles.length) {
        throw new Error('Add at least one target role before generating.')
      }

      const response = await fetch('/api/generations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestedRoles,
          jobType,
          location,
          modelTier,
          templateId,
        }),
      })
      const payload = (await response.json()) as { error?: string; generation?: GenerationRecord }
      if (!response.ok || !payload.generation) {
        throw new Error(payload.error || 'Unable to queue generation.')
      }
      router.push(`/generate?id=${payload.generation.id}`)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Generation failed.')
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="min-h-screen px-6 py-16 text-center text-[var(--muted-foreground)]">Loading dashboard...</div>
  }

  if (!data) {
    return <div className="min-h-screen px-6 py-16 text-center text-[var(--error)]">{error || 'Dashboard unavailable.'}</div>
  }

  const generationsLeft = Math.max(0, data.profile.generationsLimit - data.profile.generationsUsed)
  const recentJobCount = data.generations.reduce((count, generation) => count + generation.jobs.length, 0)
  const sourceCount = new Set(data.generations.flatMap((generation) => generation.jobs.map((job) => job.sourcePlatform))).size

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <header className="glass-panel flex flex-col gap-5 rounded-[32px] px-8 py-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <BrandLogo size="md" />
            <h1 className="mt-3 text-4xl font-semibold text-[var(--foreground)]">Build a calmer application flow from one saved base CV.</h1>
            <p className="mt-4 text-base leading-8 text-[var(--muted-foreground)]">
              Welcome back, {data.profile.fullName}. We will help you match jobs across platforms, prepare tailored documents, and keep every next step in one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link className="rounded-full border border-[var(--border-strong)] bg-white px-4 py-3 text-sm font-medium text-[var(--foreground)] dark:bg-[var(--card)]" href="/account">
              Account
            </Link>
            <button className="rounded-full bg-[var(--brand-ink)] px-4 py-3 text-sm font-semibold text-white" onClick={handleLogout} type="button">
              Log out
            </button>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          {[
            { label: 'Current plan', value: data.profile.plan, tone: 'text-[var(--foreground)]' },
            { label: 'Usage this cycle', value: `${data.profile.generationsUsed} / ${data.profile.generationsLimit}`, tone: 'text-[var(--foreground)]' },
            { label: 'Generations left', value: `${generationsLeft}`, tone: 'text-[var(--brand-success)]' },
            { label: 'Base CV status', value: data.resume ? 'Saved and ready' : 'Action needed', tone: data.resume ? 'text-[var(--brand-success)]' : 'text-[var(--warning)]' },
            { label: 'Matched jobs', value: `${recentJobCount}`, tone: 'text-[var(--foreground)]' },
            { label: 'Sources seen', value: `${sourceCount}`, tone: 'text-[var(--foreground)]' },
          ].map((item) => (
            <div key={item.label} className="glass-panel rounded-[28px] px-5 py-5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">{item.label}</p>
              <p className={`mt-3 text-2xl font-semibold ${item.tone}`}>{item.value}</p>
            </div>
          ))}
        </section>

        <div className="grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
          <section className="glass-panel rounded-[32px] px-8 py-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Generation job</p>
                <h2 className="mt-2 text-3xl font-semibold text-[var(--foreground)]">Queue a new application workspace</h2>
                <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">
                  Use your saved base CV as the source of truth, then define the roles and filters you want us to match across available job platforms.
                </p>
              </div>
              <span className="rounded-full bg-[var(--brand-success-soft)] px-4 py-2 text-sm font-semibold text-[var(--brand-success)]">
                {generationsLeft} left this cycle
              </span>
            </div>

            {!data.resume ? (
              <div className="mt-6 rounded-[24px] border border-[var(--warning-soft)] bg-[var(--warning-soft)] px-5 py-4 text-sm text-[var(--warning)]">
                Your base CV is not saved yet. Finish onboarding first.{' '}
                <Link className="font-semibold underline" href="/onboarding">
                  Open onboarding
                </Link>
              </div>
            ) : null}

            {error ? <p className="mt-6 rounded-[24px] bg-[var(--error-soft)] px-5 py-4 text-sm text-[var(--error)]">{error}</p> : null}

            <div className="mt-7 grid gap-5">
              <label className="block text-sm font-medium text-[var(--foreground)]">
                Target roles
                <textarea
                  className="mt-2 h-44 w-full rounded-[28px] border border-[var(--border)] bg-white px-5 py-4 text-sm leading-7 text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)] dark:bg-[var(--card)]"
                  onChange={(event) => setRoles(event.target.value)}
                  placeholder="Product Designer, UX Designer"
                  value={roles}
                />
                <p className="mt-2 text-xs leading-6 text-[var(--muted-foreground)]">
                  Separate roles with a comma or a new line. We will prepare one tailored document set per role.
                </p>
              </label>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <label className="block text-sm font-medium text-[var(--foreground)]">
                  Location
                  <input
                    className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)] dark:bg-[var(--card)]"
                    onChange={(event) => setLocation(event.target.value)}
                    value={location}
                  />
                </label>

                <label className="block text-sm font-medium text-[var(--foreground)]">
                  Job type
                  <select
                    className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)] dark:bg-[var(--card)]"
                    onChange={(event) => setJobType(event.target.value as JobType)}
                    value={jobType}
                  >
                    {jobTypes.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-medium text-[var(--foreground)]">
                  Model tier
                  <select
                    className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)] dark:bg-[var(--card)]"
                    onChange={(event) => setModelTier(event.target.value as ModelTier)}
                    value={modelTier}
                  >
                    <option value="standard">Standard</option>
                    <option value="premium">Premium</option>
                  </select>
                </label>

                <label className="block text-sm font-medium text-[var(--foreground)]">
                  Resume template
                  <select
                    className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--brand-blue)] dark:bg-[var(--card)]"
                    onChange={(event) => setTemplateId(event.target.value as ResumeTemplate)}
                    value={templateId}
                  >
                    {RESUME_TEMPLATE_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex justify-end">
                <button
                  className="rounded-full bg-[var(--brand-success)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-60"
                  disabled={!data.resume || submitting}
                  onClick={handleGenerate}
                  type="button"
                >
                  {submitting ? 'Building your application workspace...' : 'Generate application workspace'}
                </button>
              </div>
            </div>
          </section>

          <aside className="space-y-6">
            <section className="glass-panel rounded-[32px] px-7 py-7">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Workspace status</p>
              <div className="mt-5 space-y-4">
                <div className="rounded-3xl border border-[var(--border)] bg-white px-5 py-4 dark:bg-[var(--card)]">
                  <p className="text-sm font-semibold text-[var(--foreground)]">Saved base CV</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted-foreground)]">
                    {data.resume ? 'Your base CV is stored and ready for new generation jobs.' : 'No base CV saved yet.'}
                  </p>
                </div>
                <div className="rounded-3xl border border-[var(--border)] bg-white px-5 py-4 dark:bg-[var(--card)]">
                  <p className="text-sm font-semibold text-[var(--foreground)]">Default resume template</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted-foreground)]">
                    {getResumeTemplateName(data.resume?.templateId || templateId)}
                  </p>
                </div>
                <div className="rounded-3xl border border-[var(--border)] bg-white px-5 py-4 dark:bg-[var(--card)]">
                  <p className="text-sm font-semibold text-[var(--foreground)]">Default location</p>
                  <p className="mt-2 text-sm leading-7 text-[var(--muted-foreground)]">{location || 'Not set'}</p>
                </div>
              </div>
            </section>

            <section className="glass-panel rounded-[32px] px-7 py-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Recent activity</p>
                  <h2 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">Application workspaces</h2>
                </div>
                <Link className="text-sm font-semibold text-[var(--brand-blue)]" href="/account">
                  View all
                </Link>
              </div>
              <div className="mt-5 space-y-4">
                {data.generations.length ? (
                  data.generations.map((generation) => (
                    <Link
                      key={generation.id}
                      className="block rounded-[28px] border border-[var(--border)] bg-white px-5 py-5 transition hover:border-[var(--brand-blue)] dark:bg-[var(--card)]"
                      href={`/generate?id=${generation.id}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold leading-6 text-[var(--foreground)]">{generation.requestedRoles.join(', ')}</p>
                        <span className="rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                          {getGenerationStatusLabel(generation.status)}
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">{generation.location} - {generation.progressLabel}</p>
                      {generation.jobs.length ? (
                        <p className="mt-2 text-xs font-medium uppercase tracking-[0.16em] text-[var(--muted-foreground)]">
                          {generation.jobs.length} matched jobs from {new Set(generation.jobs.map((job) => job.sourcePlatform)).size} sources
                        </p>
                      ) : null}
                    </Link>
                  ))
                ) : (
                  <div className="rounded-[28px] border border-dashed border-[var(--border-strong)] bg-white px-5 py-5 text-sm leading-7 text-[var(--muted-foreground)] dark:bg-[var(--card)]">
                    No generation jobs yet. Once your base CV is saved, you can queue your first application workspace here.
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}
