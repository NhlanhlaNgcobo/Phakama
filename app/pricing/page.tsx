'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Plan } from '@/lib/domain'

const plans: Array<{
  id: Plan
  name: string
  price: string
  description: string
  features: string[]
  accent?: string
}> = [
  {
    id: 'free',
    name: 'Free',
    price: 'R0',
    description: 'A clean starting point for validating the workflow with one monthly generation.',
    features: ['1 monthly generation', 'Upload or build one base CV', 'Download one packaged application ZIP'],
  },
  {
    id: 'starter',
    name: 'Starter',
    price: 'R79',
    description: 'For active job seekers managing several role batches through one organized workspace.',
    features: ['5 monthly generations', 'Role-specific application packs', 'PayFast billing and durable downloads'],
    accent: 'ring-2 ring-[var(--brand-blue)]',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 'R149',
    description: 'Higher monthly volume for serious search periods and more premium generation usage.',
    features: ['25 monthly generations', 'Premium model tier', 'Priority-ready workflow for heavier use'],
  },
] as const

export default function PricingPage() {
  const router = useRouter()
  const [loadingPlan, setLoadingPlan] = useState<Plan | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleCheckout(plan: Plan) {
    if (plan === 'free') {
      router.push('/auth/signup')
      return
    }

    try {
      setLoadingPlan(plan)
      setError(null)
      const response = await fetch('/api/payfast/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })
      const data = (await response.json()) as { error?: string; url?: string }
      if (!response.ok || !data.url) {
        throw new Error(data.error || 'Unable to start checkout.')
      }
      window.location.href = data.url
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : 'Checkout failed.')
      setLoadingPlan(null)
    }
  }

  return (
    <div className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="glass-panel rounded-[32px] px-8 py-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--brand-blue)]">Zivuse pricing</p>
          <h1 className="mx-auto mt-3 max-w-4xl text-5xl font-semibold text-[var(--foreground)]">Simple plan choices for a focused, professional application workflow.</h1>
          <p className="mx-auto mt-5 max-w-3xl text-lg leading-8 text-[var(--muted-foreground)]">
            Use the free plan to validate the workflow, then move into a monthly plan that matches how actively you are applying. Billing runs through PayFast.
          </p>
        </section>

        {error ? <p className="mx-auto max-w-2xl rounded-2xl bg-[var(--error-soft)] px-4 py-3 text-center text-sm text-[var(--error)]">{error}</p> : null}

        <section className="grid gap-6 xl:grid-cols-3">
          {plans.map((plan) => (
            <section key={plan.id} className={`glass-panel rounded-[32px] px-8 py-8 ${plan.accent || ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--brand-blue)]">{plan.name}</p>
                  <p className="mt-4 text-5xl font-semibold text-[var(--foreground)]">
                    {plan.price}
                    <span className="ml-2 text-lg font-medium text-[var(--muted-foreground)]">/month</span>
                  </p>
                </div>
                {plan.id === 'starter' ? (
                  <span className="rounded-full bg-[var(--brand-blue-soft)] px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand-blue)]">
                    Most balanced
                  </span>
                ) : null}
              </div>

              <p className="mt-5 text-sm leading-7 text-[var(--muted-foreground)]">{plan.description}</p>

              <ul className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="rounded-2xl border border-[var(--border)] bg-white px-4 py-3 text-sm text-[var(--foreground)]">
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                className="mt-8 w-full rounded-full bg-[var(--brand-ink)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-navy)] disabled:opacity-60"
                disabled={loadingPlan !== null}
                onClick={() => handleCheckout(plan.id)}
                type="button"
              >
                {loadingPlan === plan.id ? 'Redirecting...' : plan.id === 'free' ? 'Start free' : `Choose ${plan.name}`}
              </button>
            </section>
          ))}
        </section>

        <section className="glass-panel grid gap-5 rounded-[32px] px-8 py-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-blue)]">Need more context first?</p>
            <p className="mt-3 text-base leading-8 text-[var(--muted-foreground)]">
              You can create an account, complete onboarding, and move through the free workflow before choosing a paid plan.
            </p>
          </div>
          <Link className="rounded-full border border-[var(--border-strong)] bg-white px-5 py-3 text-sm font-semibold text-[var(--foreground)]" href="/auth/signup">
            Create your workspace
          </Link>
        </section>
      </div>
    </div>
  )
}
