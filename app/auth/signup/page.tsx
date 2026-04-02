'use client'

import React, { useState, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function SignUpForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    })

    if (signUpError) {
      setError(signUpError.message)
      setLoading(false)
      return
    }

    const redirectTo = searchParams.get('redirect_to') || '/onboarding'
    router.push(redirectTo)
  }

  return (
    <div className="auth-card">
      {/* Logo */}
      <div className="auth-logo">
        <div className="logo-icon">P</div>
        <span className="logo-text">PHAKAMA</span>
      </div>

      <h1 className="auth-title">Create your account</h1>
      <p className="auth-subtitle">Start generating tailored job applications in minutes</p>

      <form onSubmit={handleSignUp} className="auth-form">
        {/* Full Name */}
        <div className="field-group">
          <label htmlFor="fullName" className="field-label">Full Name</label>
          <input
            id="fullName"
            type="text"
            required
            autoComplete="name"
            placeholder="Thabo Nkosi"
            className="field-input"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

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

        {/* Password */}
        <div className="field-group">
          <label htmlFor="password" className="field-label">Password</label>
          <div className="password-wrapper">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className="field-input password-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="password-toggle"
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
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
            <><Loader2 size={18} className="spin" /> Creating account…</>
          ) : (
            <><UserPlus size={18} /> Sign Up</>
          )}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account?{' '}
        <Link href="/auth/login" className="auth-link">Log in</Link>
      </p>

      <AuthStyles />
    </div>
  )
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}><Loader2 size={24} className="spin text-slate-400" /></div>}>
      <SignUpForm />
    </Suspense>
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
      .password-wrapper {
        position: relative;
      }
      .password-input {
        padding-right: 2.75rem;
      }
      .password-toggle {
        position: absolute;
        right: 0.75rem;
        top: 50%;
        transform: translateY(-50%);
        background: none;
        border: none;
        cursor: pointer;
        color: #6b7280;
        display: flex;
        align-items: center;
        padding: 0;
      }
      .password-toggle:hover { color: #2E86AB; }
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
      }
      .auth-btn:hover:not(:disabled) {
        opacity: 0.92;
        transform: translateY(-1px);
      }
      .auth-btn:disabled {
        opacity: 0.65;
        cursor: not-allowed;
      }
      .spin {
        animation: spin 0.8s linear infinite;
      }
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
      @media (max-width: 480px) {
        .auth-card { padding: 2rem 1.25rem; border-radius: 1rem; }
      }
    ` }} />
  )
}
