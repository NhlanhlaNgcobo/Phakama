'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { FormEvent, Suspense, useState } from 'react'
import { signInWithCustomToken, signInWithEmailAndPassword } from 'firebase/auth'
import { BrandLogo } from '@/components/brand-logo'
import { firebaseClientConfigured, getFirebaseAuth } from '@/lib/firebase/client'

function LoginPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)

  async function createSession(idToken: string, fullName: string) {
    const response = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken, fullName }),
    })

    if (!response.ok) {
      const data = (await response.json()) as { error?: string }
      throw new Error(data.error || 'Unable to start session.')
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)

    try {
      if (!firebaseClientConfigured()) {
        const response = await fetch('/api/auth/local', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'login',
            email,
            password,
          }),
        })

        const data = (await response.json()) as { error?: string; redirectTo?: string }
        if (!response.ok) {
          throw new Error(data.error || 'Unable to sign in locally.')
        }

        router.push(searchParams.get('redirect_to') || data.redirectTo || '/dashboard')
        return
      }

      const auth = getFirebaseAuth()
      const credential = await signInWithEmailAndPassword(auth, email, password)
      const token = await credential.user.getIdToken()
      const fullName = credential.user.displayName || email.split('@')[0]
      await createSession(token, fullName)

      router.push(searchParams.get('redirect_to') || '/dashboard')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Login failed.')
    } finally {
      setLoading(false)
    }
  }

  async function handleDemoAccess() {
    setDemoLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/auth/demo', { method: 'POST' })
      const data = (await response.json()) as {
        error?: string
        customToken?: string
        fullName?: string
        redirectTo?: string
        sessionStarted?: boolean
      }

      if (!response.ok || !data.customToken || !data.fullName) {
        if (response.ok && data.sessionStarted) {
          router.push(data.redirectTo || '/dashboard')
          return
        }

        throw new Error(data.error || 'Unable to start demo access.')
      }

      if (data.sessionStarted) {
        router.push(data.redirectTo || '/dashboard')
        return
      }

      const auth = getFirebaseAuth()
      const credential = await signInWithCustomToken(auth, data.customToken)
      const idToken = await credential.user.getIdToken()
      await createSession(idToken, data.fullName)
      router.push('/dashboard')
    } catch (demoError) {
      setError(demoError instanceof Error ? demoError.message : 'Demo access failed.')
    } finally {
      setDemoLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-[2rem] border border-[var(--brand-border)] bg-white p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
      <div className="mb-8">
        <BrandLogo size="sm" />
        <h1 className="mt-3 text-3xl font-bold text-[var(--brand-ink)]">Sign in to your workspace</h1>
        <p className="mt-2 text-sm leading-7 text-slate-600">Return to your base CV, generation jobs, and application packs with one calm login flow.</p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            className="mt-1 w-full rounded-2xl border border-[var(--brand-border)] px-4 py-3 outline-none ring-0 transition focus:border-[var(--brand-blue)]"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Password
          <input
            className="mt-1 w-full rounded-2xl border border-[var(--brand-border)] px-4 py-3 outline-none ring-0 transition focus:border-[var(--brand-blue)]"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>

        {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <button
          className="w-full rounded-2xl bg-[var(--brand-blue)] px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          disabled={loading}
          type="submit"
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <div className="mt-4 rounded-2xl border border-[var(--brand-border)] bg-slate-50 p-4">
        <p className="text-sm font-medium text-[var(--brand-ink)]">Need quick test access?</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Use the demo workspace with a saved base CV and pro-level feature access.
        </p>
        <button
          className="mt-3 w-full rounded-2xl border border-[var(--brand-border)] bg-white px-4 py-3 font-semibold text-[var(--brand-ink)] transition hover:border-[var(--brand-blue)] disabled:opacity-60"
          disabled={demoLoading || loading}
          onClick={handleDemoAccess}
          type="button"
        >
          {demoLoading ? 'Opening demo workspace...' : 'Continue with demo account'}
        </button>
      </div>

      <div className="mt-6 flex items-center justify-between text-sm text-slate-600">
        <Link className="font-medium text-[var(--brand-blue)]" href="/auth/reset">
          Forgot password?
        </Link>
        <Link className="font-medium text-[var(--brand-blue)]" href="/auth/signup">
          Create account
        </Link>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="w-full max-w-md rounded-[2rem] border border-[var(--brand-border)] bg-white p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">Loading...</div>}>
      <LoginPageContent />
    </Suspense>
  )
}
