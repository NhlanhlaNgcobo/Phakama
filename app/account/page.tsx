'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  UserCircle, FileText, CreditCard, ListChecks, Users, 
  ArrowLeft, CheckCircle2, AlertCircle, Loader2, Download, 
  RefreshCw, Copy, ChevronDown, ChevronUp 
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { User, Plan, Resume, Generation } from '@/lib/supabase/types'

// ── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(iso: string) {
  if (!iso) return '—'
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

const PLAN_LABELS: Record<Plan, string> = {
  free: 'Free',
  starter: 'Starter',
  pro: 'Pro',
  career_boost: 'Career Boost',
  agency: 'Agency',
}

const PLAN_PRICES: Record<Plan, number> = {
  free: 0,
  starter: 79,
  pro: 149,
  career_boost: 249,
  agency: 799,
}

// ── Components ───────────────────────────────────────────────────────────────
export default function AccountPage() {
  const router = useRouter()
  const supabase = createClient()

  const [activeTab, setActiveTab] = useState<'profile'|'cv'|'subscription'|'history'|'referrals'>('profile')
  const [loading, setLoading] = useState(true)

  // Data
  const [userProfile, setUserProfile] = useState<User | null>(null)
  const [resume, setResume] = useState<Resume | null>(null)
  const [generations, setGenerations] = useState<Generation[]>([])

  // Load Data
  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }

      const [profileRes, resumeRes, genRes] = await Promise.all([
        supabase.from('users').select('*').eq('id', user.id).single(),
        supabase.from('resumes').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).single(),
        supabase.from('generations').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
      ])

      if (profileRes.data) setUserProfile(profileRes.data as User)
      if (resumeRes.data) setResume(resumeRes.data as Resume)
      if (genRes.data) setGenerations(genRes.data as Generation[])

      setLoading(false)
    }
    init()
  }, [])

  if (loading) {
    return (
      <div className="acc-bg loading-screen">
        <Loader2 size={40} className="spin text-brand" />
        <p>Loading account details...</p>
        <AccountStyles />
      </div>
    )
  }

  return (
    <div className="acc-bg">
      <div className="acc-container">
        
        <header className="acc-header">
          <button className="back-btn" onClick={() => router.push('/dashboard')}>
            <ArrowLeft size={18} /> Back to Dashboard
          </button>
          <h1 className="acc-title">Account Settings</h1>
        </header>

        <div className="acc-layout">
          {/* Sidebar Tabs */}
          <aside className="acc-sidebar">
            <nav className="tab-menu">
              <button className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
                <UserCircle size={18} /> Profile
              </button>
              <button className={`tab-btn ${activeTab === 'cv' ? 'active' : ''}`} onClick={() => setActiveTab('cv')}>
                <FileText size={18} /> My CV
              </button>
              <button className={`tab-btn ${activeTab === 'subscription' ? 'active' : ''}`} onClick={() => setActiveTab('subscription')}>
                <CreditCard size={18} /> Subscription
              </button>
              <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>
                <ListChecks size={18} /> Generation History
              </button>
              <button className={`tab-btn ${activeTab === 'referrals' ? 'active' : ''}`} onClick={() => setActiveTab('referrals')}>
                <Users size={18} /> Refer a Friend
              </button>
            </nav>
          </aside>

          {/* Content Area */}
          <main className="acc-content">
            {activeTab === 'profile' && <TabProfile userProfile={userProfile} setUserProfile={setUserProfile} supabase={supabase} />}
            {activeTab === 'cv' && <TabMyCV resume={resume} router={router} />}
            {activeTab === 'subscription' && <TabSubscription userProfile={userProfile} router={router} supabase={supabase} />}
            {activeTab === 'history' && <TabHistory generations={generations} router={router} />}
            {activeTab === 'referrals' && <TabReferrals userProfile={userProfile} />}
          </main>
        </div>

      </div>
      <AccountStyles />
    </div>
  )
}

// ── Tab 1: Profile ───────────────────────────────────────────────────────────
function TabProfile({ userProfile, setUserProfile, supabase }: any) {
  const [fullName, setFullName] = useState(userProfile?.full_name || '')
  const [locationStr, setLocationStr] = useState('') // In a real app we'd add 'location_preference' to users table
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState({ type: '', text: '' })

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMsg({ type: '', text: '' })

    try {
      // Update basic fields
      const { error: dbErr } = await supabase
        .from('users')
        .update({ full_name: fullName })
        .eq('id', userProfile.id)

      if (dbErr) throw dbErr

      // Update password if provided
      if (password.trim()) {
        const { error: authErr } = await supabase.auth.updateUser({ password })
        if (authErr) throw authErr
        setPassword('')
      }

      setUserProfile({ ...userProfile, full_name: fullName })
      setMsg({ type: 'success', text: 'Profile updated successfully.' })
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message || 'Failed to update profile.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="tab-panel">
      <h2>Profile Overview</h2>
      <p className="tab-desc">Manage your personal information and security settings.</p>

      {msg.text && (
        <div className={`alert alert-${msg.type}`}>
          {msg.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          {msg.text}
        </div>
      )}

      <form onSubmit={handleSave} className="acc-form">
        <div className="form-group">
          <label>Full Name</label>
          <input 
            type="text" 
            className="field-input" 
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Email Address</label>
          <input 
            type="email" 
            className="field-input text-muted" 
            value={userProfile?.email || ''} 
            disabled 
          />
          <span className="field-hint">To change your email address, please contact support.</span>
        </div>

        <div className="form-group">
          <label>Current Location Preference</label>
          <input 
            type="text" 
            className="field-input" 
            placeholder="e.g. Cape Town"
            value={locationStr}
            onChange={(e) => setLocationStr(e.target.value)}
          />
        </div>

        <div className="form-divider" />
        
        <h3>Change Password</h3>
        <div className="form-group">
          <label>New Password</label>
          <input 
            type="password" 
            className="field-input" 
            placeholder="Leave blank to keep current"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? <><Loader2 size={16} className="spin" /> Saving...</> : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}

// ── Tab 2: My CV ─────────────────────────────────────────────────────────────
function TabMyCV({ resume, router }: any) {
  const [expanded, setExpanded] = useState(false)

  if (!resume || (!resume.raw_text && !resume.structured_data)) {
    return (
      <div className="tab-panel">
        <h2>My CV</h2>
        <div className="empty-box">
          <FileText size={48} className="text-muted" />
          <h3>No CV on file</h3>
          <p>Get started by uploading your existing CV or building one with AI.</p>
          <div className="action-row mt-4">
            <button className="btn-primary" onClick={() => router.push('/onboarding?path=upload')}>Upload CV</button>
            <button className="btn-secondary" onClick={() => router.push('/onboarding?path=build')}>Build with AI</button>
          </div>
        </div>
      </div>
    )
  }

  const rawText = resume.raw_text || JSON.stringify(resume.structured_data, null, 2)
  const isLong = rawText.length > 500
  const displayText = expanded || !isLong ? rawText : rawText.substring(0, 500) + '...'

  return (
    <div className="tab-panel">
      <h2>My CV</h2>
      <p className="tab-desc">This is the base CV profile we use to generate your tailored applications.</p>

      <div className="cv-preview-box">
        <div className="cv-meta">
          <strong>Last updated:</strong> {formatDate(resume.created_at)}
        </div>
        
        <div className="cv-content-wrap">
          <pre className="cv-text">{displayText}</pre>
          {isLong && !expanded && (
            <button className="btn-link" onClick={() => setExpanded(true)}>
              Show full CV <ChevronDown size={14} />
            </button>
          )}
          {isLong && expanded && (
            <button className="btn-link" onClick={() => setExpanded(false)}>
              Show less <ChevronUp size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="action-row mt-4">
        <button className="btn-primary" onClick={() => router.push('/onboarding?path=upload')}>
          <RefreshCw size={16} /> Re-upload my CV
        </button>
        <button className="btn-secondary" onClick={() => router.push('/onboarding?path=build')}>
          Rebuild my CV with AI
        </button>
      </div>
    </div>
  )
}

// ── Tab 3: Subscription ──────────────────────────────────────────────────────
function TabSubscription({ userProfile, router, supabase }: any) {
  const [showCancel, setShowCancel] = useState(false)
  const plan: Plan = userProfile?.plan || 'free'
  const used = userProfile?.generations_used || 0
  const limit: number = userProfile?.generations_limit || 1
  
  const pct = Math.min(100, Math.round((used / limit) * 100))
  const price = PLAN_PRICES[plan]
  
  // Predict next billing date simply as 30 days from creation
  const created = new Date(userProfile?.created_at || Date.now())
  created.setDate(created.getDate() + 30)

  const handleCancel = async () => {
    // In reality this hits your stripe/payfast API 
    await supabase.from('users').update({ plan: 'free', generations_limit: 1 }).eq('id', userProfile.id)
    window.location.reload()
  }

  return (
    <div className="tab-panel">
      <h2>Subscription & Billing</h2>

      <div className="sub-card">
        <div className="sub-header">
          <div>
            <h3>Current Plan</h3>
            <span className="plan-badge-large">{PLAN_LABELS[plan]}</span>
          </div>
          <div className="sub-price">
            <strong>R{price}</strong>/month
          </div>
        </div>

        <div className="sub-usage">
          <div className="usage-labels">
            <span><strong>{used}</strong> of <strong>{limit}</strong> generations used this month</span>
            <span>{pct}%</span>
          </div>
          <div className="progress-bar-container">
            <div className={`progress-bar-fill ${pct >= 100 ? 'bg-danger' : ''}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
        
        {plan !== 'free' && (
          <p className="billing-date">Next billing date: <strong>{formatDate(created.toISOString())}</strong></p>
        )}

        <div className="action-row mt-4">
          <button className="btn-primary" onClick={() => router.push('/pricing')}>
            Upgrade Plan
          </button>
          {plan !== 'free' && (
            <button className="btn-cancel" onClick={() => setShowCancel(true)}>
              Cancel Subscription
            </button>
          )}
        </div>

        {showCancel && (
          <div className="cancel-modal">
            <div className="cancel-content">
              <h4>Are you sure?</h4>
              <p>You will lose access to premium AI models, bulk job spreadsheets, and priority processing at the end of your billing cycle.</p>
              <div className="action-row">
                <button className="btn-secondary" onClick={() => setShowCancel(false)}>Keep Plan</button>
                <button className="btn-danger-solid" onClick={handleCancel}>Confirm Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <h3 className="mt-6 mb-3">Invoice History</h3>
      {plan === 'free' ? (
        <p className="text-muted text-sm">You have no invoices on the Free plan.</p>
      ) : (
        <table className="acc-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Amount</th>
              <th>Plan</th>
              <th>Download</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{formatDate(userProfile?.created_at)}</td>
              <td>R{price}.00</td>
              <td>{PLAN_LABELS[plan]}</td>
              <td><a href="#" className="link-muted"><Download size={14} /> PDF</a></td>
            </tr>
          </tbody>
        </table>
      )}
    </div>
  )
}

// ── Tab 4: Generation History ────────────────────────────────────────────────
function TabHistory({ generations, router }: any) {
  return (
    <div className="tab-panel">
      <h2>Generation History</h2>
      <p className="tab-desc">Access your previous batches of resumes, cover letters, and job spreadsheets.</p>

      {generations?.length === 0 ? (
        <div className="empty-box">
          <ListChecks size={48} className="text-muted" />
          <h3>No generations found</h3>
          <p>You haven't generated any job applications yet.</p>
          <button className="btn-primary mt-4" onClick={() => router.push('/dashboard')}>Go to Dashboard</button>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="acc-table gen-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Roles</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {generations.map((gen: Generation) => {
                const date = new Date(gen.created_at)
                const isExpired = (Date.now() - date.getTime()) > (7 * 24 * 60 * 60 * 1000)
                
                return (
                  <tr key={gen.id}>
                    <td>{formatDate(gen.created_at)}</td>
                    <td>
                      <div className="roles-chips">
                        {gen.job_roles.slice(0, 2).map((r, i) => (
                          <span key={i} className="chip">{r}</span>
                        ))}
                        {gen.job_roles.length > 2 && <span className="chip text-muted">+{gen.job_roles.length - 2}</span>}
                      </div>
                    </td>
                    <td><StatusBadge status={gen.status} /></td>
                    <td>
                      {gen.status === 'processing' ? (
                        <span className="text-muted text-sm">Working...</span>
                      ) : gen.status === 'failed' ? (
                        <span className="text-error text-sm">Failed</span>
                      ) : isExpired ? (
                        <button className="btn-secondary btn-sm" onClick={() => router.push('/dashboard')}>
                          Re-generate
                        </button>
                      ) : (
                        <a href={gen.zip_url || '#'} className="btn-primary btn-sm" download>
                          <Download size={14} /> ZIP File
                        </a>
                      )}
                      {isExpired && gen.status === 'complete' && <div className="text-xs text-muted mt-1">Link expired</div>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── Tab 5: Referrals ─────────────────────────────────────────────────────────
function TabReferrals({ userProfile }: any) {
  const [copied, setCopied] = useState(false)
  
  // Dummy data for visual
  const refCode = userProfile?.id?.substring(0, 8).toUpperCase() || 'PHAKAMA24'
  const refLink = `https://phakama.co.za/ref/${refCode}`

  const handleCopy = () => {
    navigator.clipboard.writeText(refLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="tab-panel">
      <h2>Refer a Friend</h2>
      <p className="tab-desc">Give R50 credit, get R50 credit towards your next billing cycle.</p>

      <div className="referral-hero">
        <div className="ref-icon">🤝</div>
        <h3>Share Phakama</h3>
        <p>When your friend signs up using your link and generates their first batch, both of you earn R50 in account credits.</p>

        <div className="ref-link-box">
          <input type="text" readOnly value={refLink} className="ref-input" />
          <button className="ref-copy-btn" onClick={handleCopy}>
            {copied ? <CheckCircle2 size={18} /> : <Copy size={18} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="ref-stats-grid">
        <div className="ref-stat-card">
          <div className="stat-value">3</div>
          <div className="stat-label">Friends Referred</div>
        </div>
        <div className="ref-stat-card">
          <div className="stat-value">R100</div>
          <div className="stat-label">Credits Earned</div>
        </div>
        <div className="ref-stat-card">
          <div className="stat-value text-muted">R50</div>
          <div className="stat-label text-muted">Pending Credits</div>
        </div>
      </div>
    </div>
  )
}

// ── Styles ───────────────────────────────────────────────────────────────────
function AccountStyles() {
  return (
    <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, -apple-system, sans-serif; }
      
      .acc-bg { min-height: 100vh; background: #f0f4f8; padding: 2rem 1.5rem; color: #0f172a; }
      .loading-screen { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; color: #64748b; gap: 1rem; }
      
      .acc-container { max-width: 1100px; margin: 0 auto; }
      
      .acc-header { display: flex; flex-direction: column; gap: 1rem; margin-bottom: 2rem; }
      .back-btn { display: inline-flex; align-items: center; gap: 0.5rem; background: none; border: none; color: #64748b; font-weight: 600; cursor: pointer; padding: 0; }
      .back-btn:hover { color: #1B4F72; }
      .acc-title { font-size: 2rem; font-weight: 800; color: #1B4F72; margin: 0; }

      .acc-layout { display: grid; grid-template-columns: 240px 1fr; gap: 2.5rem; }
      @media (max-width: 768px) { .acc-layout { grid-template-columns: 1fr; } }
      
      /* Sidebar */
      .tab-menu { display: flex; flex-direction: column; gap: 0.35rem; }
      @media (max-width: 768px) { .tab-menu { flex-direction: row; overflow-x: auto; padding-bottom: 1rem; } }
      
      .tab-btn {
        display: flex; align-items: center; gap: 0.75rem; padding: 0.85rem 1rem;
        background: transparent; border: none; border-radius: 0.75rem;
        font-size: 0.95rem; font-weight: 600; color: #475569; cursor: pointer;
        text-align: left; transition: all 0.2s; white-space: nowrap;
      }
      .tab-btn:hover { background: #e2e8f0; color: #1B4F72; }
      .tab-btn.active { background: #fff; color: #1B4F72; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }

      /* Panels */
      .tab-panel { background: #fff; border-radius: 1.25rem; padding: 2.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); border: 1px solid #e2e8f0; }
      @media (max-width: 600px) { .tab-panel { padding: 1.5rem; } }
      
      .tab-panel h2 { font-size: 1.5rem; font-weight: 800; margin: 0 0 0.5rem; color: #1B4F72; }
      .tab-panel h3 { font-size: 1.15rem; font-weight: 700; margin: 0 0 1rem; color: #0f172a; }
      .tab-desc { color: #64748b; font-size: 0.95rem; margin: 0 0 2rem; }

      /* Forms */
      .acc-form { max-width: 500px; }
      .form-group { margin-bottom: 1.25rem; display: flex; flex-direction: column; gap: 0.4rem; }
      .form-group label { font-size: 0.85rem; font-weight: 700; color: #334155; }
      .field-input { width: 100%; padding: 0.7rem 1rem; border: 1.5px solid #e2e8f0; border-radius: 0.6rem; font-size: 0.95rem; }
      .field-input:focus { border-color: #2E86AB; outline: none; }
      .field-input:disabled { background: #f8fafc; cursor: not-allowed; }
      .field-hint { font-size: 0.8rem; color: #94a3b8; }
      .form-divider { height: 1px; background: #e2e8f0; margin: 2rem 0; }

      /* Buttons & Actions */
      .action-row { display: flex; gap: 1rem; flex-wrap: wrap; }
      .mt-4 { margin-top: 1rem; }
      .mt-6 { margin-top: 3rem; }
      .mb-3 { margin-bottom: 1rem; }

      .btn-primary { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; background: linear-gradient(135deg, #007A4D, #005a38); color: #fff; font-weight: 700; padding: 0.75rem 1.5rem; border-radius: 0.75rem; border: none; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s; text-decoration: none; }
      .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,122,77,0.3); }
      .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
      
      .btn-secondary { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; background: #f1f5f9; color: #1B4F72; font-weight: 600; padding: 0.75rem 1.5rem; border-radius: 0.75rem; border: 1.5px solid #e2e8f0; cursor: pointer; transition: all 0.2s; text-decoration: none; }
      .btn-secondary:hover { background: #e2e8f0; border-color: #cbd5e1; }

      .btn-cancel { background: none; border: none; font-weight: 600; color: #94a3b8; font-size: 0.9rem; cursor: pointer; text-decoration: underline; padding: 0.75rem 0; }
      .btn-cancel:hover { color: #dc2626; }
      
      .btn-link { background: none; border: none; color: #2E86AB; font-weight: 600; font-size: 0.9rem; margin-top: 0.75rem; cursor: pointer; display: flex; align-items: center; gap: 0.3rem; padding: 0; }

      .btn-sm { padding: 0.4rem 0.85rem; font-size: 0.8rem; border-radius: 0.5rem; }
      .btn-danger-solid { background: #dc2626; color: #fff; font-weight: 700; padding: 0.75rem 1.5rem; border-radius: 0.75rem; border: none; cursor: pointer; }

      /* General Utils */
      .text-muted { color: #64748b; }
      .text-error { color: #dc2626; }
      .link-muted { color: #64748b; text-decoration: none; display: flex; align-items: center; gap: 0.3rem; }
      .link-muted:hover { color: #1B4F72; }
      .spin { animation: spin 1s linear infinite; }
      @keyframes spin { 100% { transform: rotate(360deg); } }
      .text-sm { font-size: 0.85rem; }
      .text-xs { font-size: 0.75rem; line-height: 1; }
      
      .alert { padding: 0.75rem 1rem; border-radius: 0.6rem; display: flex; align-items: center; gap: 0.5rem; font-size: 0.9rem; font-weight: 500; margin-bottom: 1.5rem; }
      .alert-success { background: #dcfce7; color: #14532d; border: 1px solid #bbf7d0; }
      .alert-error { background: #fee2e2; color: #7f1d1d; border: 1px solid #fecaca; }

      /* CV Previews */
      .empty-box { border: 2px dashed #e2e8f0; border-radius: 1rem; padding: 3rem 1.5rem; display: flex; flex-direction: column; align-items: center; text-align: center; }
      .empty-box h3 { color: #334155; margin: 1rem 0 0.5rem; }
      .empty-box p { color: #64748b; margin: 0; max-width: 300px; }

      .cv-preview-box { border: 1px solid #e2e8f0; border-radius: 0.85rem; overflow: hidden; }
      .cv-meta { background: #f8fafc; padding: 0.75rem 1rem; border-bottom: 1px solid #e2e8f0; font-size: 0.85rem; color: #475569; }
      .cv-content-wrap { padding: 1rem; background: #fafafa; }
      .cv-text { margin: 0; font-family: monospace; font-size: 0.85rem; white-space: pre-wrap; word-break: break-word; color: #334155; }

      /* Subscription */
      .sub-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 1rem; padding: 1.5rem; }
      .sub-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
      .sub-header h3 { margin: 0 0 0.4rem; color: #64748b; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em; }
      .plan-badge-large { background: linear-gradient(135deg, #1B4F72, #2E86AB); color: #fff; font-size: 1.25rem; font-weight: 800; padding: 0.4rem 1rem; border-radius: 99px; }
      .sub-price { text-align: right; color: #64748b; }
      .sub-price strong { font-size: 1.75rem; color: #0f172a; }

      .sub-usage { margin-bottom: 1.5rem; }
      .usage-labels { display: flex; justify-content: space-between; font-size: 0.9rem; color: #475569; margin-bottom: 0.5rem; }
      .progress-bar-container { width: 100%; height: 10px; background: #e2e8f0; border-radius: 99px; overflow: hidden; }
      .progress-bar-fill { height: 100%; background: #007A4D; border-radius: 99px; }
      .progress-bar-fill.bg-danger { background: #dc2626; }
      .billing-date { margin: 0; font-size: 0.9rem; color: #475569; }

      .cancel-modal { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 1rem; }
      .cancel-content { background: #fff; padding: 2rem; border-radius: 1rem; max-width: 400px; text-align: center; }
      .cancel-content h4 { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 1rem; }
      .cancel-content p { color: #64748b; font-size: 0.95rem; margin: 0 0 1.5rem; line-height: 1.5; }

      /* Table Styles */
      .table-responsive { overflow-x: auto; width: 100%; }
      .acc-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
      .acc-table th { text-align: left; padding: 0.75rem 1rem; color: #64748b; font-weight: 600; border-bottom: 1px solid #e2e8f0; }
      .acc-table td { padding: 1rem; border-bottom: 1px solid #f1f5f9; color: #334155; }
      .roles-chips { display: flex; flex-wrap: wrap; gap: 0.3rem; }
      .chip { background: #f1f5f9; color: #1B4F72; font-size: 0.75rem; font-weight: 600; padding: 0.2rem 0.5rem; border-radius: 99px; }

      /* Badges */
      .status-badge { display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.8rem; font-weight: 600; padding: 0.3rem 0.7rem; border-radius: 99px; }
      .status-processing { background: #fef9c3; color: #713f12; }
      .status-complete { background: #dcfce7; color: #14532d; }
      .status-failed { background: #fee2e2; color: #7f1d1d; }

      /* Referrals */
      .referral-hero { background: linear-gradient(135deg, #1B4F72, #0d283a); color: #fff; padding: 2.5rem 2rem; border-radius: 1rem; margin-bottom: 2rem; text-align: center; }
      .ref-icon { font-size: 3rem; line-height: 1; margin-bottom: 1rem; }
      .referral-hero h3 { color: #fff; margin: 0 0 0.5rem; font-size: 1.5rem; }
      .referral-hero p { margin: 0 0 1.5rem; color: #cbd5e1; font-size: 0.95rem; max-width: 400px; margin-inline: auto; }
      
      .ref-link-box { display: flex; max-width: 400px; margin: 0 auto; background: #fff; border-radius: 0.75rem; overflow: hidden; padding: 0.3rem; }
      .ref-input { flex: 1; border: none; padding: 0.75rem 1rem; outline: none; font-size: 0.9rem; color: #334155; background: transparent; }
      .ref-copy-btn { background: #e8f4f9; color: #1B4F72; border: none; padding: 0 1rem; font-weight: 700; border-radius: 0.5rem; cursor: pointer; display: flex; align-items: center; gap: 0.4rem; transition: background 0.2s; }
      .ref-copy-btn:hover { background: #d0e8f2; }

      .ref-stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
      @media (max-width: 600px) { .ref-stats-grid { grid-template-columns: 1fr; } }
      .ref-stat-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 1rem; padding: 1.5rem; text-align: center; }
      .stat-value { font-size: 2rem; font-weight: 800; color: #2E86AB; margin-bottom: 0.25rem; }
      .stat-label { font-size: 0.85rem; font-weight: 600; color: #334155; }
    ` }} />
  )
}
