'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  LayoutDashboard, ListChecks, UserCircle, LogOut, Plus, X,
  Download, Loader2, Zap, ChevronDown, TrendingUp, Sparkles,
  MapPin, Briefcase, Cpu, ArrowUpRight, Clock, CheckCircle2,
  AlertCircle, RefreshCw
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { User, Generation, Plan, JobType } from '@/lib/supabase/types'

// ── Constants ──────────────────────────────────────────────────────────────
const JOB_TYPES: { value: JobType; label: string; desc: string }[] = [
  { value: 'remote',    label: 'Remote Work',          desc: 'Work from anywhere' },
  { value: 'hybrid',   label: 'Hybrid',                desc: 'Some days in office' },
  { value: 'permanent',label: 'Permanent / Full-time', desc: 'Stable long-term' },
  { value: 'contract', label: 'Contract',              desc: 'Fixed-term project' },
  { value: 'part-time',label: 'Part-time',             desc: 'Flexible hours' },
  { value: 'any',      label: 'Any Type',              desc: 'Open to all options' },
]

const LOCATION_SUGGESTIONS = [
  'Johannesburg', 'Cape Town', 'Durban', 'Pretoria', 'Port Elizabeth', 'South Africa'
]

const ROLE_SUGGESTIONS = [
  'Software Developer', 'Accountant', 'Marketing Manager', 'Sales Rep',
  'Data Analyst', 'HR Manager', 'Teacher', 'Nurse', 'Project Manager', 'Operations Manager'
]

const PLAN_LABELS: Record<Plan, { label: string; colour: string }> = {
  free:          { label: 'Free',         colour: '#64748b' },
  starter:       { label: 'Starter',      colour: '#2E86AB' },
  pro:           { label: 'Pro',          colour: '#007A4D' },
  career_boost:  { label: 'Career Boost', colour: '#FFB612' },
  agency:        { label: 'Agency',       colour: '#7c3aed' },
}

const PRO_PLANS: Plan[] = ['pro', 'career_boost', 'agency']

// ── Helpers ─────────────────────────────────────────────────────────────────
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: '2-digit', month: 'short', year: 'numeric'
  })
}

function StatusBadge({ status }: { status: Generation['status'] }) {
  const cfg = {
    processing: { icon: <Loader2 size={13} className="spin" />, label: 'Processing', cls: 'status-processing' },
    complete:   { icon: <CheckCircle2 size={13} />,             label: 'Complete',   cls: 'status-complete'   },
    failed:     { icon: <AlertCircle size={13} />,              label: 'Failed',     cls: 'status-failed'     },
  }[status]
  return (
    <span className={`status-badge ${cfg.cls}`}>
      {cfg.icon} {cfg.label}
    </span>
  )
}

// ──────────────────────────────────────────────────────────────────────────
// Main Page Component
// ──────────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter()
  const supabase = createClient()

  // ── Data state ──
  const [userProfile, setUserProfile] = useState<User | null>(null)
  const [generations, setGenerations] = useState<Generation[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [navOpen, setNavOpen] = useState(false)

  // ── Form state ──
  const [jobType, setJobType] = useState<JobType>('any')
  const [location, setLocation] = useState('')
  const [locationOpen, setLocationOpen] = useState(false)
  const [roles, setRoles] = useState<string[]>([''])
  const [aiModel, setAiModel] = useState<'standard' | 'premium'>('standard')
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState<string | null>(null)

  const locationRef = useRef<HTMLDivElement>(null)

  // ── Load user + generations ──────────────────────────────────────────────
  useEffect(() => {
    async function loadData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/auth/login'); return }

      const [profileRes, genRes] = await Promise.all([
        supabase.from('users').select('*').eq('id', user.id).single(),
        supabase.from('generations').select('*').eq('user_id', user.id)
          .order('created_at', { ascending: false }).limit(20),
      ])

      if (profileRes.data) setUserProfile(profileRes.data as User)
      if (genRes.data)    setGenerations(genRes.data as Generation[])
      setLoadingData(false)
    }
    loadData()
  }, [])

  // Close location dropdown on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (locationRef.current && !locationRef.current.contains(e.target as Node)) {
        setLocationOpen(false)
      }
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  // ── Role helpers ─────────────────────────────────────────────────────────
  const addRole = () => {
    if (roles.length < 10) setRoles([...roles, ''])
  }
  const removeRole = (i: number) => {
    const updated = roles.filter((_, idx) => idx !== i)
    setRoles(updated.length ? updated : [''])
  }
  const updateRole = (i: number, val: string) => {
    const updated = [...roles]; updated[i] = val; setRoles(updated)
  }
  const addSuggestion = (s: string) => {
    if (roles.length >= 10) return
    if (roles.includes(s)) return
    if (roles[0] === '' && roles.length === 1) { setRoles([s]); return }
    setRoles([...roles, s])
  }

  // ── Logout ───────────────────────────────────────────────────────────────
  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  // ── Generate ─────────────────────────────────────────────────────────────
  const handleGenerate = async () => {
    const validRoles = roles.filter(r => r.trim())
    if (!validRoles.length) { setGenError('Please enter at least one job role.'); return }
    if (!location.trim())   { setGenError('Please enter a location.'); return }
    if (!userProfile)       return

    if (userProfile.generations_used >= userProfile.generations_limit) {
      setGenError('You have used all your generations for this plan. Please upgrade to continue.')
      return
    }

    setGenError(null)
    setGenerating(true)

    try {
      const { data: newGen, error } = await supabase
        .from('generations')
        .insert({
          user_id:   userProfile.id,
          job_roles: validRoles,
          job_type:  jobType,
          location:  location.trim(),
          status:    'processing',
        })
        .select()
        .single()

      if (error) throw error

      // Optimistically update UI
      setGenerations(prev => [newGen as Generation, ...prev])
      setUserProfile(prev => prev ? { ...prev, generations_used: prev.generations_used + 1 } : prev)

      // TODO: call actual generation backend when ready
      router.push(`/generate?id=${(newGen as Generation).id}&model=${aiModel}`)
    } catch (err: any) {
      setGenError('Something went wrong. Please try again.')
    } finally {
      // Don't set generating to false here so the button stays locked during redirect
    }
  }

  // ── Render loading ───────────────────────────────────────────────────────
  if (loadingData) {
    return (
      <div className="db-loading">
        <Loader2 size={40} className="spin" />
        <p>Loading your dashboard…</p>
        <DashStyles />
      </div>
    )
  }

  const plan = userProfile?.plan || 'free'
  const planCfg = PLAN_LABELS[plan]
  const genUsed  = userProfile?.generations_used  ?? 0
  const genLimit = userProfile?.generations_limit ?? 1
  const genLeft  = Math.max(0, genLimit - genUsed)
  const isFree   = plan === 'free'
  const isPro    = PRO_PLANS.includes(plan)

  return (
    <div className="db-shell">
      {/* ─── HEADER ───────────────────────────────────────────────────── */}
      <header className="db-header">
        <div className="db-logo">
          <div className="logo-icon">P</div>
          <span className="logo-text">PHAKAMA</span>
        </div>

        {/* Desktop Nav */}
        <nav className="db-nav-desktop">
          <a href="/dashboard" className="nav-link active"><LayoutDashboard size={16} /> Dashboard</a>
          <a href="/account" className="nav-link"><UserCircle size={16} /> Account</a>
          <button onClick={handleLogout} className="nav-link nav-logout"><LogOut size={16} /> Logout</button>
        </nav>

        {/* User Badge */}
        <div className="db-user-badge">
          <div style={{ textAlign: 'right' }}>
            <p className="user-name">{userProfile?.full_name || userProfile?.email || 'User'}</p>
            <span className="plan-badge" style={{ background: planCfg.colour }}>{planCfg.label}</span>
          </div>
          <div className="user-avatar">
            {(userProfile?.full_name || 'U').charAt(0).toUpperCase()}
          </div>
        </div>
      </header>

      <main className="db-main">
        {/* ── Plan upgrade banner (free users only) ──────────────────── */}
        {isFree && (
          <div className="upgrade-banner">
            <div className="upgrade-left">
              <Zap size={20} />
              <div>
                <strong>You&rsquo;re on the Free plan</strong>
                <p>Upgrade to get more generations, premium AI models, and bulk downloads.</p>
              </div>
            </div>
            <a href="/account" className="upgrade-btn">
              Upgrade Now <ArrowUpRight size={16} />
            </a>
          </div>
        )}

        {/* ── HERO — Generation Form ──────────────────────────────────── */}
        <section className="gen-card">
          <div className="gen-card-header">
            <div>
              <h1 className="gen-card-title">Generate Your Job Applications</h1>
              <p className="gen-card-subtitle">
                Fill in the details below and we'll create tailored documents for every role.
              </p>
            </div>
            <div className="gen-progress-pill">
              <TrendingUp size={15} />
              {genLeft} generation{genLeft !== 1 ? 's' : ''} left
            </div>
          </div>

          {/* STEP 1 — Job Type */}
          <div className="step-block">
            <div className="step-label">
              <span className="step-num">1</span>
              <Briefcase size={16} />
              Job Type
            </div>
            <div className="job-type-grid">
              {JOB_TYPES.map(jt => (
                <button
                  key={jt.value}
                  className={`job-type-pill ${jobType === jt.value ? 'selected' : ''}`}
                  onClick={() => setJobType(jt.value)}
                >
                  <span className="jt-label">{jt.label}</span>
                  <span className="jt-desc">{jt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* STEP 2 — Location */}
          <div className="step-block">
            <div className="step-label">
              <span className="step-num">2</span>
              <MapPin size={16} />
              Location
            </div>
            <div className="location-wrapper" ref={locationRef}>
              <input
                type="text"
                id="location-input"
                className="field-input"
                placeholder="e.g. Cape Town, Johannesburg, or South Africa"
                value={location}
                onChange={e => setLocation(e.target.value)}
                onFocus={() => setLocationOpen(true)}
              />
              {locationOpen && (
                <div className="location-dropdown">
                  {LOCATION_SUGGESTIONS.filter(s =>
                    s.toLowerCase().includes(location.toLowerCase())
                  ).map(s => (
                    <button
                      key={s}
                      className="location-option"
                      onMouseDown={() => { setLocation(s); setLocationOpen(false) }}
                    >
                      <MapPin size={14} /> {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* STEP 3 — Job Roles */}
          <div className="step-block">
            <div className="step-label">
              <span className="step-num">3</span>
              <ListChecks size={16} />
              Job Roles
              <span className="step-hint">Enter up to 10 roles you want to apply for</span>
            </div>

            {/* Suggestion chips */}
            <div className="role-chips">
              {ROLE_SUGGESTIONS.map(s => (
                <button
                  key={s}
                  className={`role-chip ${roles.includes(s) ? 'active' : ''}`}
                  onClick={() => addSuggestion(s)}
                  disabled={roles.length >= 10 || roles.includes(s)}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Role inputs */}
            <div className="roles-list">
              {roles.map((role, i) => (
                <div key={i} className="role-row">
                  <span className="role-num">{i + 1}</span>
                  <input
                    type="text"
                    className="field-input"
                    placeholder={`e.g. ${ROLE_SUGGESTIONS[i % ROLE_SUGGESTIONS.length]}`}
                    value={role}
                    onChange={e => updateRole(i, e.target.value)}
                  />
                  {roles.length > 1 && (
                    <button className="role-remove" onClick={() => removeRole(i)} aria-label="Remove role">
                      <X size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {roles.length < 10 && (
              <button className="add-role-btn" onClick={addRole}>
                <Plus size={15} /> Add another role
              </button>
            )}
          </div>

          {/* STEP 4 — AI Model (Pro+ only) */}
          {isPro && (
            <div className="step-block">
              <div className="step-label">
                <span className="step-num">4</span>
                <Cpu size={16} />
                AI Model
              </div>
              <div className="model-options">
                <button
                  className={`model-pill ${aiModel === 'standard' ? 'selected' : ''}`}
                  onClick={() => setAiModel('standard')}
                >
                  <Sparkles size={18} />
                  <div>
                    <strong>Standard</strong>
                    <span>Claude Sonnet · Recommended</span>
                  </div>
                  {aiModel === 'standard' && <CheckCircle2 size={18} className="model-check" />}
                </button>
                <button
                  className={`model-pill ${aiModel === 'premium' ? 'selected' : ''}`}
                  onClick={() => setAiModel('premium')}
                >
                  <Zap size={18} />
                  <div>
                    <strong>Premium</strong>
                    <span>Claude Opus · Best quality, uses more credits</span>
                  </div>
                  {aiModel === 'premium' && <CheckCircle2 size={18} className="model-check" />}
                </button>
              </div>
            </div>
          )}

          {/* Error */}
          {genError && (
            <div className="gen-error" role="alert">
              <AlertCircle size={16} /> {genError}
            </div>
          )}

          {/* CTA */}
          <div className="gen-cta-area">
            <button
              className="gen-btn"
              onClick={handleGenerate}
              disabled={generating || genLeft === 0}
            >
              {generating
                ? <><Loader2 size={20} className="spin" /> Submitting Job…</>
                : <><Zap size={20} /> Generate My Applications</>
              }
            </button>
            <p className="gen-credits">
              {genLeft > 0
                ? <>You have <strong>{genLeft}</strong> generation{genLeft !== 1 ? 's' : ''} remaining on your {planCfg.label} plan.</>
                : <>You&rsquo;ve used all your generations. <a href="/account" className="upgrade-inline">Upgrade your plan</a> to generate more.</>
              }
            </p>
          </div>
        </section>

        {/* ── RECENT GENERATIONS ─────────────────────────────────────── */}
        <section className="recent-section">
          <div className="recent-header">
            <h2><Clock size={18} /> Recent Generations</h2>
            <button className="refresh-btn" onClick={() => window.location.reload()}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>

          {generations.length === 0 ? (
            <div className="empty-state">
              <ListChecks size={48} />
              <h3>No generations yet</h3>
              <p>Fill in the form above and hit &ldquo;Generate&rdquo; to create your first batch of job applications.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="gen-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Roles</th>
                    <th>Type</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Download</th>
                  </tr>
                </thead>
                <tbody>
                  {generations.map(gen => {
                    const date = new Date(gen.created_at)
                    const isExpired = Date.now() - date.getTime() > 7 * 24 * 60 * 60 * 1000

                    return (
                      <tr key={gen.id}>
                        <td className="td-date">{formatDate(gen.created_at)}</td>
                        <td className="td-roles">
                          <div className="roles-display">
                            {gen.job_roles.slice(0, 3).map((r, i) => (
                              <span key={i} className="role-tag">{r}</span>
                            ))}
                            {gen.job_roles.length > 3 && (
                              <span className="role-tag more">+{gen.job_roles.length - 3}</span>
                            )}
                          </div>
                        </td>
                        <td className="td-type">{gen.job_type}</td>
                        <td className="td-loc">{gen.location || '—'}</td>
                        <td><StatusBadge status={gen.status} /></td>
                        <td>
                          {gen.status === 'processing' ? (
                            <span className="text-muted text-sm" style={{ color: '#64748b' }}>Working...</span>
                          ) : isExpired && gen.status === 'complete' ? (
                            <div className="expired-note">
                              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>This download has expired.</span><br/>
                              <button
                                style={{ background: 'none', border: 'none', color: '#2E86AB', fontSize: '0.75rem', padding: 0, cursor: 'pointer', textDecoration: 'underline' }}
                                onClick={() => {
                                  setRoles(gen.job_roles)
                                  setJobType(gen.job_type)
                                  setLocation(gen.location || '')
                                  window.scrollTo({ top: 0, behavior: 'smooth' })
                                }}
                              >
                                Click here to regenerate
                              </button>
                            </div>
                          ) : gen.status === 'complete' && gen.zip_url ? (
                            <a
                              href={gen.zip_url}
                              className="dl-btn"
                              download
                            >
                              <Download size={14} /> ZIP
                            </a>
                          ) : (
                            <span className="dl-na">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <DashStyles />
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────
// Styles
// ──────────────────────────────────────────────────────────────────────────
function DashStyles() {
  return (
    <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
      /* ── Reset / Base ── */
      *, *::before, *::after { box-sizing: border-box; }
      .db-shell { min-height: 100vh; background: #f0f4f8; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; }

      /* ── Loading ── */
      .db-loading { height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; color: #64748b; }

      /* ── Header ── */
      .db-header {
        background: #fff;
        border-bottom: 1px solid #e2e8f0;
        padding: 0 2rem;
        height: 64px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        position: sticky;
        top: 0;
        z-index: 50;
        box-shadow: 0 1px 3px rgba(0,0,0,.06);
      }
      .db-logo { display: flex; align-items: center; gap: 0.55rem; text-decoration: none; }
      .logo-icon {
        width: 34px; height: 34px; border-radius: 9px;
        background: linear-gradient(135deg, #2E86AB, #1B4F72);
        color: #fff; font-weight: 800; font-size: 1rem;
        display: flex; align-items: center; justify-content: center;
      }
      .logo-text { font-size: 1.05rem; font-weight: 800; letter-spacing: 0.12em; color: #1B4F72; }

      .db-nav-desktop {
        display: flex; align-items: center; gap: 0.25rem;
      }
      .nav-link {
        display: flex; align-items: center; gap: 0.5rem;
        padding: 0.5rem 0.85rem; border-radius: 8px;
        font-size: 0.88rem; font-weight: 500; color: #475569;
        text-decoration: none; border: none; background: none; cursor: pointer;
        transition: all 0.15s;
      }
      .nav-link:hover, .nav-link.active { background: #f1f5f9; color: #1B4F72; }
      .nav-logout { color: #dc2626; }
      .nav-logout:hover { background: #fee2e2; color: #dc2626; }

      .db-user-badge { display: flex; align-items: center; gap: 0.75rem; }
      .user-name { font-size: 0.88rem; font-weight: 600; color: #0f172a; margin: 0 0 0.15rem; }
      .plan-badge {
        font-size: 0.7rem; font-weight: 700; padding: 0.2rem 0.6rem;
        border-radius: 99px; color: #fff; text-transform: uppercase; letter-spacing: 0.04em;
      }
      .user-avatar {
        width: 38px; height: 38px; border-radius: 50%;
        background: linear-gradient(135deg, #2E86AB, #1B4F72);
        color: #fff; font-weight: 700; font-size: 1rem;
        display: flex; align-items: center; justify-content: center;
      }

      /* ── Main ── */
      .db-main { max-width: 960px; margin: 0 auto; padding: 2rem 1.5rem 4rem; display: flex; flex-direction: column; gap: 1.75rem; }

      /* ── Upgrade Banner ── */
      .upgrade-banner {
        background: linear-gradient(135deg, #1B4F72, #2E86AB);
        color: #fff; border-radius: 1rem;
        padding: 1.25rem 1.75rem;
        display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      }
      .upgrade-left { display: flex; gap: 1rem; align-items: center; }
      .upgrade-left > svg { flex-shrink: 0; color: #FFB612; }
      .upgrade-left strong { display: block; font-size: 1rem; margin-bottom: 0.15rem; }
      .upgrade-left p { margin: 0; font-size: 0.85rem; opacity: 0.85; }
      .upgrade-btn {
        flex-shrink: 0;
        display: flex; align-items: center; gap: 0.4rem;
        background: #FFB612; color: #1B4F72;
        font-weight: 700; font-size: 0.875rem;
        padding: 0.6rem 1.25rem; border-radius: 8px;
        text-decoration: none; transition: opacity 0.15s;
      }
      .upgrade-btn:hover { opacity: 0.9; }

      /* ── Generation Card ── */
      .gen-card {
        background: #fff; border-radius: 1.25rem;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,.05), 0 2px 4px -2px rgba(0,0,0,.04);
        padding: 2rem;
        border: 1px solid #e2e8f0;
      }
      .gen-card-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; margin-bottom: 2rem; }
      .gen-card-title { font-size: 1.5rem; font-weight: 800; color: #1B4F72; margin: 0 0 0.25rem; }
      .gen-card-subtitle { font-size: 0.9rem; color: #64748b; margin: 0; }
      .gen-progress-pill {
        display: flex; align-items: center; gap: 0.4rem;
        background: #f0f9ff; border: 1px solid #bae6fd;
        color: #0369a1; font-size: 0.8rem; font-weight: 600;
        padding: 0.4rem 0.85rem; border-radius: 99px;
        white-space: nowrap; flex-shrink: 0;
      }

      /* ── Steps ── */
      .step-block { margin-bottom: 2rem; }
      .step-label {
        display: flex; align-items: center; gap: 0.5rem;
        font-size: 0.9rem; font-weight: 700; color: #334155;
        margin-bottom: 1rem;
      }
      .step-num {
        width: 24px; height: 24px; border-radius: 50%;
        background: #1B4F72; color: #fff;
        font-size: 0.75rem; font-weight: 800;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .step-hint { font-size: 0.8rem; font-weight: 400; color: #94a3b8; margin-left: 0.25rem; }

      /* ── Job Type Grid ── */
      .job-type-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; }
      @media (max-width: 640px) { .job-type-grid { grid-template-columns: repeat(2, 1fr); } }
      .job-type-pill {
        border: 1.5px solid #e2e8f0; border-radius: 0.75rem;
        padding: 0.85rem 1rem; text-align: left; cursor: pointer;
        background: #f8fafc; display: flex; flex-direction: column; gap: 0.2rem;
        transition: all 0.15s;
      }
      .job-type-pill:hover { border-color: #2E86AB; background: #f0f7fa; }
      .job-type-pill.selected { border-color: #2E86AB; background: #e8f4f9; }
      .jt-label { font-size: 0.875rem; font-weight: 700; color: #0f172a; }
      .jt-desc  { font-size: 0.78rem; color: #64748b; }
      .job-type-pill.selected .jt-label { color: #1B4F72; }

      /* ── Location ── */
      .location-wrapper { position: relative; }
      .field-input {
        width: 100%; padding: 0.7rem 1rem;
        border: 1.5px solid #e2e8f0; border-radius: 0.6rem;
        font-size: 0.95rem; color: #0f172a; background: #f9fafb;
        outline: none; transition: border-color 0.15s, box-shadow 0.15s;
      }
      .field-input:focus { border-color: #2E86AB; box-shadow: 0 0 0 3px rgba(46,134,171,.12); background: #fff; }
      .location-dropdown {
        position: absolute; top: calc(100% + 6px); left: 0; right: 0;
        background: #fff; border: 1px solid #e2e8f0; border-radius: 0.75rem;
        box-shadow: 0 10px 25px -5px rgba(0,0,0,.1); z-index: 10;
        overflow: hidden;
      }
      .location-option {
        display: flex; align-items: center; gap: 0.5rem;
        width: 100%; padding: 0.75rem 1rem;
        text-align: left; font-size: 0.9rem; color: #334155;
        background: none; border: none; cursor: pointer;
        transition: background 0.1s;
      }
      .location-option:hover { background: #f1f5f9; }

      /* ── Role Chips ── */
      .role-chips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1rem; }
      .role-chip {
        font-size: 0.8rem; padding: 0.35rem 0.8rem; border-radius: 99px;
        border: 1.5px solid #cbd5e1; background: #f8fafc; color: #475569;
        cursor: pointer; transition: all 0.15s; font-weight: 500;
      }
      .role-chip:hover:not(:disabled) { border-color: #2E86AB; color: #1B4F72; background: #f0f7fa; }
      .role-chip.active { border-color: #2E86AB; background: #e8f4f9; color: #1B4F72; font-weight: 700; }
      .role-chip:disabled { opacity: 0.4; cursor: default; }

      /* ── Role inputs ── */
      .roles-list { display: flex; flex-direction: column; gap: 0.6rem; margin-bottom: 0.75rem; }
      .role-row { display: flex; align-items: center; gap: 0.5rem; }
      .role-num {
        width: 24px; height: 24px; border-radius: 50%;
        background: #e2e8f0; color: #64748b;
        font-size: 0.72rem; font-weight: 700;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .role-remove {
        flex-shrink: 0; width: 30px; height: 30px; border-radius: 6px;
        border: 1px solid #e2e8f0; background: #f8fafc;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; color: #94a3b8; transition: all 0.15s;
      }
      .role-remove:hover { background: #fee2e2; border-color: #fca5a5; color: #dc2626; }
      .add-role-btn {
        display: inline-flex; align-items: center; gap: 0.4rem;
        font-size: 0.875rem; font-weight: 600; color: #2E86AB;
        background: none; border: none; cursor: pointer; padding: 0;
        transition: opacity 0.15s;
      }
      .add-role-btn:hover { opacity: 0.8; }

      /* ── AI Model ── */
      .model-options { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
      @media (max-width: 500px) { .model-options { grid-template-columns: 1fr; } }
      .model-pill {
        display: flex; align-items: center; gap: 0.85rem;
        border: 1.5px solid #e2e8f0; border-radius: 0.85rem;
        padding: 1rem 1.25rem; cursor: pointer; background: #f8fafc;
        transition: all 0.15s; position: relative;
        text-align: left;
      }
      .model-pill:hover { border-color: #2E86AB; background: #f0f7fa; }
      .model-pill.selected { border-color: #1B4F72; background: #e8f4f9; }
      .model-pill > svg { flex-shrink: 0; color: #2E86AB; }
      .model-pill div { flex: 1; }
      .model-pill strong { display: block; font-size: 0.9rem; font-weight: 700; color: #0f172a; }
      .model-pill span { font-size: 0.78rem; color: #64748b; }
      .model-check { color: #007A4D; flex-shrink: 0; }

      /* ── CTA ── */
      .gen-error {
        display: flex; align-items: center; gap: 0.5rem;
        background: #fee2e2; border: 1px solid #fca5a5;
        border-radius: 0.6rem; color: #dc2626;
        font-size: 0.875rem; padding: 0.7rem 1rem; margin-bottom: 1.25rem;
      }
      .gen-cta-area { display: flex; flex-direction: column; align-items: center; gap: 0.85rem; padding-top: 0.5rem; }
      .gen-btn {
        display: flex; align-items: center; justify-content: center; gap: 0.6rem;
        padding: 1rem 2.5rem; border-radius: 0.85rem; border: none;
        background: linear-gradient(135deg, #007A4D, #005a38);
        color: #fff; font-size: 1.05rem; font-weight: 700; cursor: pointer;
        min-width: 280px; transition: all 0.2s;
        box-shadow: 0 4px 14px 0 rgba(0,122,77,0.4);
      }
      .gen-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 22px 0 rgba(0,122,77,0.4); }
      .gen-btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; box-shadow: none; background: #94a3b8; }
      .gen-credits { font-size: 0.85rem; color: #64748b; text-align: center; margin: 0; }
      .upgrade-inline { color: #2E86AB; font-weight: 600; }

      /* ── Recent Generations ── */
      .recent-section {
        background: #fff; border-radius: 1.25rem;
        border: 1px solid #e2e8f0;
        box-shadow: 0 1px 3px rgba(0,0,0,.04);
        overflow: hidden;
      }
      .recent-header {
        display: flex; align-items: center; justify-content: space-between;
        padding: 1.25rem 1.75rem; border-bottom: 1px solid #e2e8f0;
      }
      .recent-header h2 {
        display: flex; align-items: center; gap: 0.5rem;
        font-size: 1.05rem; font-weight: 700; color: #1B4F72; margin: 0;
      }
      .refresh-btn {
        display: flex; align-items: center; gap: 0.4rem;
        font-size: 0.82rem; color: #64748b; background: #f8fafc;
        border: 1px solid #e2e8f0; border-radius: 6px; padding: 0.4rem 0.8rem; cursor: pointer;
      }
      .refresh-btn:hover { background: #f1f5f9; }

      .empty-state {
        padding: 4rem 2rem; text-align: center; color: #94a3b8;
        display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
      }
      .empty-state h3 { font-size: 1.1rem; color: #64748b; margin: 0.5rem 0 0.25rem; }
      .empty-state p  { font-size: 0.9rem; max-width: 400px; margin: 0; }

      /* ── Table ── */
      .table-wrapper { overflow-x: auto; }
      .gen-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
      .gen-table th {
        padding: 0.75rem 1.25rem; text-align: left;
        font-size: 0.78rem; font-weight: 700; color: #94a3b8;
        text-transform: uppercase; letter-spacing: 0.06em;
        background: #f8fafc; border-bottom: 1px solid #e2e8f0;
        white-space: nowrap;
      }
      .gen-table td { padding: 1rem 1.25rem; border-bottom: 1px solid #f1f5f9; color: #334155; }
      .gen-table tr:last-child td { border-bottom: none; }
      .gen-table tr:hover td { background: #fafbfd; }

      .td-date { color: #475569; white-space: nowrap; font-size: 0.82rem; }
      .td-type { text-transform: capitalize; white-space: nowrap; }
      .td-loc  { color: #64748b; font-size: 0.85rem; }

      .roles-display { display: flex; flex-wrap: wrap; gap: 0.3rem; }
      .role-tag {
        font-size: 0.75rem; padding: 0.2rem 0.6rem;
        border-radius: 99px; background: #f0f7fa; color: #1B4F72; font-weight: 600;
        border: 1px solid #bae6fd;
      }
      .role-tag.more { background: #f1f5f9; color: #64748b; border-color: #e2e8f0; }

      .status-badge {
        display: inline-flex; align-items: center; gap: 0.35rem;
        font-size: 0.8rem; font-weight: 600; padding: 0.3rem 0.7rem;
        border-radius: 99px; white-space: nowrap;
      }
      .status-processing { background: #fef9c3; color: #713f12; }
      .status-complete   { background: #dcfce7; color: #14532d; }
      .status-failed     { background: #fee2e2; color: #7f1d1d; }

      .dl-btn {
        display: inline-flex; align-items: center; gap: 0.35rem;
        background: #2E86AB; color: #fff;
        font-size: 0.8rem; font-weight: 600; padding: 0.35rem 0.8rem;
        border-radius: 6px; text-decoration: none;
        transition: opacity 0.15s;
      }
      .dl-btn:hover { opacity: 0.85; }
      .dl-na { color: #cbd5e1; }

      /* ── Shared ── */
      .spin { animation: spin 1s linear infinite; display: inline-block; }
      @keyframes spin { to { transform: rotate(360deg); } }

      @media (max-width: 768px) {
        .db-header { padding: 0 1rem; }
        .db-nav-desktop { display: none; }
        .db-main { padding: 1.25rem 1rem 3rem; }
        .gen-card { padding: 1.5rem 1.25rem; }
        .gen-card-header { flex-direction: column; }
        .upgrade-banner { flex-direction: column; align-items: flex-start; }
      }
    ` }} />
  )
}
