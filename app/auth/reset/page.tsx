'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2, Mail, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function ResetPage() {
  const supabase = createClient()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/update-password`,
    })

    if (resetError) {
      setError(resetError.message)
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
  }

  if (success) {
    return (
      <div className="auth-card">
        <div className="auth-logo">
          <div className="logo-icon">P</div>
          <span className="logo-text">PHAKAMA</span>
        </div>

        <div className="success-state">
          <div className="success-icon">
            <CheckCircle2 size={48} color="#007A4D" />
          </div>
          <h2 className="success-title">Check your inbox</h2>
          <p className="success-body">
            We&apos;ve sent a password reset link to <strong>{email}</strong>.<br />
            Follow the link in the email to set a new password.
          </p>
          <Link href="/auth/login" className="auth-btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', textDecoration: 'none', marginTop: '1.5rem' }}>
            Back to Login
          </Link>
        </div>

        <AuthStyles />
      </div>
    )
  }

  return (
    <div className="auth-card">
      {/* Logo */}
      <div className="auth-logo">
        <div className="logo-icon">P</div>
        <span className="logo-text">PHAKAMA</span>
      </div>

      <h1 className="auth-title">Reset your password</h1>
      <p className="auth-subtitle">
        Enter your email address and we&apos;ll send you a reset link.
      </p>

      <form onSubmit={handleReset} className="auth-form">
        {/* Email */}
        <div className="field-group">
          <label htmlFor="email" className="field-label">Email Address</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="thabo@example.co.za"
            className="field-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {/* Error */}
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {/* Submit */}
        <button type="submit" disabled={loading} className="auth-btn">
          {loading ? (
            <><Loader2 size={18} className="spin" /> Sending link…</>
          ) : (
            <><Mail size={18} /> Send Reset Link</>
          )}
        </button>
      </form>

      <p className="auth-switch">
        Remember your password?{' '}
        <Link href="/auth/login" className="auth-link">Log in</Link>
      </p>

      <AuthStyles />
    </div>
  )
}

function AuthStyles() {
  return (
    <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
      .auth-card {
        background: rgba(255,255,255,0.97);
        border-radius: 1.25rem;
        padding: 2.5rem 2rem;
        width: 100%;
        max-width: 440px;
        box-shadow:
          0 25px 60px rgba(0,0,0,0.3),
          0 0 0 1px rgba(255,255,255,0.1);
      }
      .auth-logo {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        margin-bottom: 1.75rem;
        justify-content: center;
      }
      .logo-icon {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: linear-gradient(135deg, #2E86AB, #1B4F72);
        color: white;
        font-weight: 800;
        font-size: 1.2rem;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .logo-text {
        font-size: 1.2rem;
        font-weight: 800;
        letter-spacing: 0.15em;
        color: #1B4F72;
      }
      .auth-title {
        font-size: 1.5rem;
        font-weight: 700;
        color: #1B4F72;
        text-align: center;
        margin: 0 0 0.35rem;
      }
      .auth-subtitle {
        font-size: 0.875rem;
        color: #6b7280;
        text-align: center;
        margin: 0 0 1.75rem;
      }
      .auth-form {
        display: flex;
        flex-direction: column;
        gap: 1.1rem;
      }
      .field-group {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
      }
      .field-label {
        font-size: 0.82rem;
        font-weight: 600;
        color: #374151;
        letter-spacing: 0.01em;
      }
      .field-input {
        width: 100%;
        padding: 0.65rem 0.9rem;
        border: 1.5px solid #e5e7eb;
        border-radius: 0.6rem;
        font-size: 0.95rem;
        color: #111827;
        background: #f9fafb;
        outline: none;
        transition: border-color 0.15s, box-shadow 0.15s;
        box-sizing: border-box;
      }
      .field-input:focus {
        border-color: #2E86AB;
        box-shadow: 0 0 0 3px rgba(46,134,171,0.15);
        background: #fff;
      }
      .auth-error {
        background: #fef2f2;
        border: 1px solid #fca5a5;
        border-radius: 0.5rem;
        color: #dc2626;
        font-size: 0.875rem;
        padding: 0.6rem 0.85rem;
      }
      .auth-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        width: 100%;
        padding: 0.75rem;
        border-radius: 0.65rem;
        font-size: 0.95rem;
        font-weight: 600;
        border: none;
        cursor: pointer;
        background: linear-gradient(135deg, #2E86AB 0%, #1B4F72 100%);
        color: white;
        transition: opacity 0.15s, transform 0.1s;
        margin-top: 0.25rem;
        box-sizing: border-box;
      }
      .auth-btn:hover:not(:disabled) {
        opacity: 0.92;
        transform: translateY(-1px);
      }
      .auth-btn:disabled { opacity: 0.65; cursor: not-allowed; }
      .spin { animation: spin 0.8s linear infinite; }
      @keyframes spin { to { transform: rotate(360deg); } }
      .auth-switch {
        margin-top: 1.5rem;
        text-align: center;
        font-size: 0.875rem;
        color: #6b7280;
      }
      .auth-link {
        color: #2E86AB;
        font-weight: 600;
        text-decoration: none;
      }
      .auth-link:hover { text-decoration: underline; }
      .success-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 0.75rem;
      }
      .success-icon {
        background: #f0fdf4;
        border-radius: 50%;
        padding: 1rem;
        margin-bottom: 0.5rem;
      }
      .success-title {
        font-size: 1.25rem;
        font-weight: 700;
        color: #1B4F72;
        margin: 0;
      }
      .success-body {
        font-size: 0.9rem;
        color: #6b7280;
        line-height: 1.6;
        margin: 0;
      }
      @media (max-width: 480px) {
        .auth-card { padding: 2rem 1.25rem; border-radius: 1rem; }
      }
    ` }} />
  )
}
