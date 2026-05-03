import Link from 'next/link'
import { BrandLogo } from '@/components/brand-logo'

const workflow = [
  {
    step: '01',
    title: 'Save one strong base CV',
    description: 'Upload an existing CV or build one with guided prompts so every generation job starts from a clean source.',
  },
  {
    step: '02',
    title: 'Queue roles with clear filters',
    description: 'Select target roles, preferred location, and job type, then let Zivuse prepare a focused application pack.',
  },
  {
    step: '03',
    title: 'Review matched jobs and apply with confidence',
    description: 'Open an application hub with job links, matched resumes, cover letters, and a ZIP export when you want everything together.',
  },
] as const

const pillars = [
  'Built for South African job seekers who need structure, speed, and clean delivery.',
  'One consistent workflow across onboarding, generation jobs, billing, matched jobs, and downloads.',
  'Professional application packs and job links designed for repeat use instead of one-off experiments.',
] as const

const trustStats = [
  { label: 'Base CV workflow', value: '1 source of truth' },
  { label: 'Billing path', value: 'PayFast only' },
  { label: 'Apply experience', value: 'In-app hub + ZIP' },
] as const

export default function Home() {
  return (
    <div className="min-h-screen px-6 py-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-12">
        <header className="glass-panel flex items-center justify-between gap-4 rounded-[28px] px-5 py-4">
          <BrandLogo href="/" size="md" />
          <nav className="flex items-center gap-3">
            <Link className="rounded-full px-4 py-2 text-sm font-medium text-[var(--muted-foreground)] transition hover:bg-white dark:hover:bg-[var(--card)]" href="/pricing">
              Pricing
            </Link>
            <Link className="rounded-full border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-[var(--foreground)] transition hover:border-[var(--brand-blue)] dark:bg-[var(--card)]" href="/auth/login">
              Sign in
            </Link>
            <Link className="rounded-full bg-[var(--brand-ink)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy)]" href="/auth/signup">
              Create account
            </Link>
          </nav>
        </header>

        <main className="space-y-10">
          <section className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
            <div className="glass-panel rounded-[32px] px-8 py-10 lg:px-10 lg:py-12">
              <p className="inline-flex rounded-full border border-[var(--border-strong)] bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)] dark:bg-[var(--card)]">
                Calm, credible, production-ready
              </p>
              <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-tight text-[var(--foreground)] lg:text-6xl">
                The professional way to turn one base CV into multiple targeted application packs.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--muted-foreground)]">
                Zivuse combines the discipline of a work platform with a more human application workflow. Save your base CV once, queue focused generation jobs, review matched roles, and keep every document organized.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link className="rounded-full bg-[var(--brand-success)] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-95" href="/auth/signup">
                  Start with the free plan
                </Link>
                <Link className="rounded-full border border-[var(--border-strong)] bg-white px-5 py-3 text-sm font-semibold text-[var(--foreground)] transition hover:border-[var(--brand-blue)] dark:bg-[var(--card)]" href="/pricing">
                  Review plans
                </Link>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {trustStats.map((item) => (
                  <div key={item.label} className="rounded-3xl border border-[var(--border)] bg-white/80 px-4 py-4 dark:bg-[var(--card)]">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted-foreground)]">{item.label}</p>
                    <p className="mt-2 text-lg font-semibold text-[var(--foreground)]">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="glass-panel rounded-[32px] px-7 py-8">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Generation queue</p>
                    <h2 className="mt-2 text-2xl font-semibold text-[var(--foreground)]">Structured like a calm application workspace</h2>
                  </div>
                  <span className="rounded-full bg-[var(--brand-success-soft)] px-3 py-2 text-xs font-semibold text-[var(--brand-success)]">
                    Apply ready
                  </span>
                </div>
                <div className="mt-6 space-y-4">
                  {workflow.map((item) => (
                    <div key={item.step} className="rounded-3xl border border-[var(--border)] bg-white px-5 py-5 dark:bg-[var(--card)]">
                      <div className="flex items-start gap-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-ink)] text-sm font-semibold text-white">
                          {item.step}
                        </div>
                        <div>
                          <h3 className="text-base font-semibold text-[var(--foreground)]">{item.title}</h3>
                          <p className="mt-2 text-sm leading-7 text-[var(--muted-foreground)]">{item.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-[32px] px-7 py-8">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Why teams trust the workflow</p>
                <div className="mt-5 space-y-4">
                  {pillars.map((item) => (
                    <div key={item} className="rounded-3xl border border-[var(--border)] bg-white px-5 py-4 text-sm leading-7 text-[var(--foreground)] dark:bg-[var(--card)]">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="glass-panel rounded-[32px] px-8 py-9">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">What you get</p>
              <h2 className="mt-3 text-3xl font-semibold text-[var(--foreground)]">A cleaner workflow from first CV to final download.</h2>
              <p className="mt-4 text-base leading-8 text-[var(--muted-foreground)]">
                Every part of Zivuse is designed around clarity: one saved base CV, one generation queue, one account area, one application hub, and one billing path that keeps your usage easy to understand.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  title: 'Guided onboarding',
                  body: 'Choose upload or build and keep your base CV stored for future jobs.',
                },
                {
                  title: 'Role-specific generation jobs',
                  body: 'Queue targeted roles with location and job-type filters that stay easy to review.',
                },
                {
                  title: 'Multi-platform job matching',
                  body: 'Bring together matched jobs, source platforms, and apply links in one workspace.',
                },
                {
                  title: 'Human, supportive guidance',
                  body: 'Move through a calmer flow with practical messages instead of robotic system language.',
                },
              ].map((item) => (
                <div key={item.title} className="glass-panel rounded-[28px] px-6 py-6">
                  <h3 className="text-lg font-semibold text-[var(--foreground)]">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-[var(--muted-foreground)]">{item.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-panel rounded-[32px] px-8 py-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Plans built for v1</p>
                <h2 className="mt-3 text-3xl font-semibold text-[var(--foreground)]">Start free, then move into a plan that matches your application pace.</h2>
                <p className="mt-4 text-base leading-8 text-[var(--muted-foreground)]">
                  Zivuse keeps the promise simple: one free generation to validate the workflow, then structured paid plans for ongoing job search volume.
                </p>
              </div>
              <Link className="rounded-full bg-[var(--brand-ink)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy)]" href="/pricing">
                View full pricing
              </Link>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
