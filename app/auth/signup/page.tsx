'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { FormEvent, Suspense, useState } from 'react'
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { BrandLogo } from '@/components/brand-logo'
import { firebaseClientConfigured, getFirebaseAuth } from '@/lib/firebase/client'

function SignUpPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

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
            action: 'signup',
            fullName,
            email,
            password,
          }),
        })

        const data = (await response.json()) as { error?: string; redirectTo?: string }
        if (!response.ok) {
          throw new Error(data.error || 'Unable to create local account.')
        }

        router.push(data.redirectTo || searchParams.get('redirect_to') || '/onboarding')
        return
      }

      const auth = getFirebaseAuth()
      const credential = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(credential.user, { displayName: fullName })
      const token = await credential.user.getIdToken()

      const response = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token, fullName }),
      })

      if (!response.ok) {
        const data = (await response.json()) as { error?: string }
        throw new Error(data.error || 'Unable to create account session.')
      }

      router.push(searchParams.get('redirect_to') || '/onboarding')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Signup failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-[2rem] border border-[var(--brand-border)] bg-white p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
      <div className="mb-8">
        <BrandLogo size="sm" />
        <h1 className="mt-3 text-3xl font-bold text-[var(--brand-ink)]">Create your Zivuse workspace</h1>
        <p className="mt-2 text-sm leading-7 text-slate-600">Set up one strong foundation CV and move through a more structured job application workflow.</p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-700">
          Full name
          <input
            className="mt-1 w-full rounded-2xl border border-[var(--brand-border)] px-4 py-3 outline-none transition focus:border-[var(--brand-blue)]"
            type="text"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            required
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Email
          <input
            className="mt-1 w-full rounded-2xl border border-[var(--brand-border)] px-4 py-3 outline-none transition focus:border-[var(--brand-blue)]"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label className="block text-sm font-medium text-slate-700">
          Password
          <input
            className="mt-1 w-full rounded-2xl border border-[var(--brand-border)] px-4 py-3 outline-none transition focus:border-[var(--brand-blue)]"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
        </label>

        {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <button
          className="w-full rounded-2xl bg-[var(--brand-blue)] px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          disabled={loading}
          type="submit"
        >
          {loading ? 'Creating workspace...' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link className="font-medium text-[var(--brand-blue)]" href="/auth/login">
          Sign in
        </Link>
      </p>
    </div>
  )
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="w-full max-w-md rounded-[2rem] border border-[var(--brand-border)] bg-white p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">Loading...</div>}>
      <SignUpPageContent />
    </Suspense>
  )
}
