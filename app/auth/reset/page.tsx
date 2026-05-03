'use client'

import Link from 'next/link'
import { FormEvent, useState } from 'react'
import { sendPasswordResetEmail } from 'firebase/auth'
import { BrandLogo } from '@/components/brand-logo'
import { firebaseClientConfigured, getFirebaseAuth } from '@/lib/firebase/client'

export default function ResetPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      if (!firebaseClientConfigured()) {
        const response = await fetch('/api/auth/local', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'reset',
            email,
          }),
        })

        const data = (await response.json()) as { error?: string; message?: string }
        if (!response.ok) {
          throw new Error(data.error || 'Unable to run local reset flow.')
        }

        setMessage(
          data.message ||
            'Local reset is simulated in development. Use your existing password or create a new local account if needed.'
        )
        return
      }

      await sendPasswordResetEmail(getFirebaseAuth(), email)
      setMessage('Password reset email sent. Check your inbox.')
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Reset failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-[2rem] border border-[var(--brand-border)] bg-white p-8 shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
      <BrandLogo size="sm" />
      <h1 className="mt-3 text-3xl font-bold text-[var(--brand-ink)]">Reset your password</h1>
      <p className="mt-2 text-sm leading-7 text-slate-600">We&apos;ll send a secure reset link so you can return to your workspace quickly.</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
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

        {message ? <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p> : null}
        {error ? <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <button
          className="w-full rounded-2xl bg-[var(--brand-blue)] px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          disabled={loading}
          type="submit"
        >
          {loading ? 'Sending...' : 'Send reset email'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link className="font-medium text-[var(--brand-blue)]" href="/auth/login">
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
