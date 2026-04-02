import Link from 'next/link'
import Image from 'next/image'
import { CheckCircle2, ChevronRight, Zap, Target, FileSearch, Sparkles, Building2, LayoutDashboard, UserPlus } from 'lucide-react'

export default function Home() {
  return (
    <div className="landing-shell">
      {/* ─── NAVBAR ──────────────────────────────────────────────────── */}
      <nav className="nav-bar">
        <div className="nav-container">
          <div className="nav-logo">
            <div className="logo-icon">P</div>
            <span className="logo-text">PHAKAMA</span>
          </div>
          <div className="nav-links">
            <Link href="/pricing" className="nav-link">Pricing</Link>
            <Link href="/auth/login" className="nav-link">Log In</Link>
            <Link href="/auth/signup" className="nav-btn">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* ─── HERO SECTION ────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-badge">
            <Sparkles size={16} className="text-sa-gold" />
            <span>AI-Powered Job Success in South Africa</span>
          </div>
          <h1 className="hero-title">
            Rise Above the Competition.<br />
            <span className="text-gradient">Get Hired Faster.</span>
          </h1>
          <p className="hero-subtitle">
            Phakama uses advanced AI to generate 10 tailored resumes, cover letters, and a custom list of South African job vacancies in 60 seconds.
          </p>
          <div className="hero-actions">
            <Link href="/auth/signup" className="btn-primary">
              Build My Application Pack <ChevronRight size={20} />
            </Link>
            <Link href="/pricing" className="btn-outline">
              View Plans & Pricing
            </Link>
          </div>
          <div className="hero-trust">
            <span>Optimised for:</span>
            <div className="trust-logos">
              <span className="trust-logo">PNet</span>
              <span className="trust-logo">Indeed</span>
              <span className="trust-logo">LinkedIn</span>
              <span className="trust-logo">Careers24</span>
              <span className="trust-logo">Zalebs</span>
            </div>
          </div>
        </div>
        <div className="hero-visual">
          <div className="visual-card main-card">
            <div className="card-header">
              <div className="header-dot red" />
              <div className="header-dot yellow" />
              <div className="header-dot green" />
            </div>
            <div className="card-body">
              <div className="skeleton-row h-8 w-3/4 mb-4" />
              <div className="skeleton-row h-4 w-full mb-2" />
              <div className="skeleton-row h-4 w-5/6 mb-6" />
              <div className="card-items">
                {[1, 2, 3].map(i => (
                  <div key={i} className="card-item animate-pulse-subtle">
                    <div className="item-icon"><FileSearch size={18} /></div>
                    <div className="item-text">
                      <div className="h-4 w-32 bg-slate-200 rounded mb-1" />
                      <div className="h-3 w-48 bg-slate-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="floating-badge badge-1">
            <Zap size={18} /> <span>10 Resumes in 60s</span>
          </div>
          <div className="floating-badge badge-2">
            <Target size={18} /> <span>ATS Optimised</span>
          </div>
        </div>
      </section>

      {/* ─── FEATURES Grid ────────────────────────────────────────────── */}
      <section className="features">
        <div className="section-header">
          <h2 className="section-title">Built for the Modern 🇿🇦 Job Seeker</h2>
          <p className="section-desc">Stop applying with one generic CV. Stand out with precision tailoring.</p>
        </div>
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon"><Building2 size={24} /></div>
            <h3>10 Tailored CVs</h3>
            <p>We generate 10 unique resumes specific to the job roles you're targeting. One size doesn't fit all anymore.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><Sparkles size={24} /></div>
            <h3>AI Cover Letters</h3>
            <p>Hand-crafted, professional cover letters that sound like you—at your best. No more 'To whom it may concern'.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><FileSearch size={24} /></div>
            <h3>Live Job Scraper</h3>
            <p>Our system scans PNet, LinkedIn, and Indeed for real-time vacancies matching your profile across South Africa.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><LayoutDashboard size={24} /></div>
            <h3>Centralised History</h3>
            <p>Keep track of all your applications and download them whenever you need from your personal dashboard.</p>
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─────────────────────────────────────────────── */}
      <section className="how-it-works">
        <h2 className="section-title">Your 3-Step Success Path</h2>
        <div className="steps-container">
          <div className="step">
            <div className="step-num">01</div>
            <h4>Upload or Build</h4>
            <p>Upload your current CV or build one from scratch with our AI Chat Assistant.</p>
          </div>
          <div className="step">
            <div className="step-num">02</div>
            <h4>Pick Your Goals</h4>
            <p>Tell us the 10 roles and locations you're targeting. We handle the hard part.</p>
          </div>
          <div className="step">
            <div className="step-num">03</div>
            <h4>Rise & Apply</h4>
            <p>Download your complete application pack and start landing interviews.</p>
          </div>
        </div>
      </section>

      {/* ─── CTA ─────────────────────────────────────────────────────── */}
      <section className="final-cta">
        <div className="cta-box">
          <h2 className="cta-title">Ready to Phakama?</h2>
          <p className="cta-desc">Join thousands of South Africans using AI to stay ahead in the job market.</p>
          <Link href="/auth/signup" className="cta-btn">
            Create My Free Account <UserPlus size={20} />
          </Link>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="footer-container">
          <div className="footer-left">
            <div className="nav-logo">
              <div className="logo-icon small">P</div>
              <span className="logo-text">PHAKAMA</span>
            </div>
            <p>Proudly South African 🇿🇦</p>
          </div>
          <div className="footer-links">
            <Link href="/pricing">Pricing</Link>
            <Link href="/auth/login">Login</Link>
            <Link href="/auth/signup">Sign Up</Link>
          </div>
        </div>
        <div className="footer-bottom">
          &copy; {new Date().getFullYear()} Phakama. All rights reserved.
        </div>
      </footer>

      <LandingStyles />
    </div>
  )
}

function LandingStyles() {
  return (
    <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
      * { box-sizing: border-box; }
      body { margin: 0; font-family: var(--font-sans), system-ui, sans-serif; background: #fff; color: #0f172a; overflow-x: hidden; }

      .landing-shell { width: 100%; }
      .nav-bar { height: 80px; display: flex; align-items: center; border-bottom: 1px solid #f1f5f9; position: sticky; top: 0; background: rgba(255,255,255,0.8); backdrop-filter: blur(10px); z-index: 100; }
      .nav-container { max-width: 1200px; margin: 0 auto; width: 100%; padding: 0 1.5rem; display: flex; justify-content: space-between; align-items: center; }
      
      .nav-logo { display: flex; align-items: center; gap: 0.6rem; }
      .logo-icon { width: 40px; height: 40px; background: linear-gradient(135deg, #2E86AB, #1B4F72); color: #fff; font-weight: 800; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
      .logo-icon.small { width: 30px; height: 30px; border-radius: 7px; font-size: 0.8rem; }
      .logo-text { font-size: 1.25rem; font-weight: 800; letter-spacing: 0.15em; color: #1B4F72; }
      
      .nav-links { display: flex; align-items: center; gap: 1.5rem; }
      .nav-link { font-weight: 600; color: #475569; text-decoration: none; font-size: 0.95rem; }
      .nav-link:hover { color: #1B4F72; }
      .nav-btn { background: #1B4F72; color: #fff; padding: 0.6rem 1.25rem; border-radius: 8px; font-weight: 700; text-decoration: none; transition: opacity 0.2s; }
      .nav-btn:hover { opacity: 0.9; }

      .hero { max-width: 1200px; margin: 0 auto; padding: 6rem 1.5rem; display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 4rem; align-items: center; }
      @media (max-width: 900px) { .hero { grid-template-columns: 1fr; text-align: center; padding: 4rem 1.5rem; } }

      .hero-badge { display: inline-flex; align-items: center; gap: 0.5rem; background: #fff8e6; border: 1px solid #ffd88a; padding: 0.5rem 1rem; border-radius: 99px; color: #9a6d00; font-weight: 700; font-size: 0.825rem; margin-bottom: 1.5rem; }
      .text-sa-gold { color: #FFB612; }
      .hero-title { font-size: 4rem; font-weight: 800; line-height: 1.1; margin-bottom: 1.5rem; color: #1B4F72; }
      @media (max-width: 600px) { .hero-title { font-size: 2.75rem; } }
      .text-gradient { background: linear-gradient(135deg, #2E86AB, #007A4D); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
      .hero-subtitle { font-size: 1.25rem; color: #64748b; line-height: 1.6; margin-bottom: 2.5rem; max-width: 600px; }
      @media (max-width: 900px) { .hero-subtitle { margin-inline: auto; } }

      .hero-actions { display: flex; gap: 1rem; margin-bottom: 3rem; }
      @media (max-width: 900px) { .hero-actions { justify-content: center; } }
      @media (max-width: 500px) { .hero-actions { flex-direction: column; } }

      .btn-primary { background: #1B4F72; color: #fff; padding: 1rem 1.75rem; border-radius: 12px; font-weight: 700; font-size: 1.1rem; display: flex; align-items: center; gap: 0.5rem; text-decoration: none; transition: transform 0.2s, box-shadow 0.2s; box-shadow: 0 4px 15px rgba(27, 79, 114, 0.2); }
      .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(27, 79, 114, 0.3); }
      .btn-outline { background: #fff; color: #1B4F72; border: 2px solid #e2e8f0; padding: 1rem 1.75rem; border-radius: 12px; font-weight: 700; font-size: 1.1rem; text-decoration: none; transition: all 0.2s; }
      .btn-outline:hover { background: #f8fafc; border-color: #1B4F72; }

      .hero-trust { display: flex; flex-direction: column; gap: 1rem; opacity: 0.7; }
      .hero-trust span { font-size: 0.875rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; }
      .trust-logos { display: flex; gap: 1.5rem; font-weight: 800; color: #94a3b8; font-size: 1.1rem; }
      @media (max-width: 900px) { .trust-logos { justify-content: center; } }

      .hero-visual { position: relative; display: flex; justify-content: center; }
      @media (max-width: 900px) { .hero-visual { display: none; } }
      .visual-card { background: #fff; border-radius: 1.25rem; box-shadow: 0 30px 60px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; overflow: hidden; width: 100%; max-width: 440px; }
      .card-header { height: 40px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; align-items: center; padding-left: 1rem; gap: 0.4rem; }
      .header-dot { width: 10px; height: 10px; border-radius: 50%; opacity: 0.4; }
      .red { background: #ef4444; } .yellow { background: #fbbf24; } .green { background: #22c55e; }
      .card-body { padding: 2rem; }
      .skeleton-row { background: #f1f5f9; border-radius: 4px; }
      .card-items { display: flex; flex-direction: column; gap: 1rem; }
      .card-item { display: flex; align-items: center; gap: 1rem; padding: 1rem; background: #f8fafc; border-radius: 0.75rem; border: 1px solid #f1f5f9; }
      .item-icon { width: 40px; height: 40px; border-radius: 10px; background: #e0f2fe; color: #0369a1; display: flex; align-items: center; justify-content: center; }
      .animate-pulse-subtle { animation: pulse 3s infinite ease-in-out; }
      @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.8; transform: scale(0.99); } }

      .floating-badge { position: absolute; background: #fff; padding: 0.75rem 1.25rem; border-radius: 1rem; display: flex; align-items: center; gap: 0.6rem; font-weight: 700; font-size: 0.9rem; box-shadow: 0 10px 25px rgba(0,0,0,0.1); border: 1px solid #f1f5f9; }
      .badge-1 { top: 20px; right: -20px; color: #007A4D; }
      .badge-2 { bottom: 40px; left: -20px; color: #1B4F72; }

      .features { background: #f8fafc; padding: 8rem 1.5rem; }
      .section-header { text-align: center; margin-bottom: 5rem; }
      .section-title { font-size: 2.5rem; font-weight: 800; color: #1B4F72; margin-bottom: 1rem; }
      @media (max-width: 600px) { .section-title { font-size: 2rem; } }
      .section-desc { font-size: 1.15rem; color: #64748b; max-width: 600px; margin: 0 auto; }

      .feature-grid { max-width: 1100px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 2rem; }
      .feature-card { background: #fff; padding: 2.5rem; border-radius: 1.5rem; border: 1px solid #e2e8f0; transition: transform 0.2s; }
      .feature-card:hover { transform: translateY(-5px); }
      .feature-icon { width: 50px; height: 50px; border-radius: 12px; background: #f0f9ff; color: #2E86AB; display: flex; align-items: center; justify-content: center; margin-bottom: 1.5rem; }
      .feature-card h3 { font-size: 1.25rem; font-weight: 700; margin-bottom: 0.75rem; color: #1B4F72; }
      .feature-card p { color: #64748b; font-size: 0.95rem; line-height: 1.6; }

      .how-it-works { padding: 8rem 1.5rem; text-align: center; }
      .steps-container { max-width: 1000px; margin: 5rem auto 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4rem; position: relative; }
      @media (max-width: 800px) { .steps-container { grid-template-columns: 1fr; gap: 3rem; } }
      .step { position: relative; }
      .step-num { font-size: 5rem; font-weight: 900; color: #f1f5f9; position: absolute; top: -50px; left: 50%; transform: translateX(-50%); z-index: -1; }
      .step h4 { font-size: 1.3rem; font-weight: 700; color: #1B4F72; margin-bottom: 0.75rem; }
      .step p { color: #64748b; font-size: 0.95rem; }

      .final-cta { padding: 6rem 1.5rem; }
      .cta-box { max-width: 1000px; margin: 0 auto; background: linear-gradient(135deg, #1B4F72, #2E86AB); border-radius: 2rem; padding: 5rem 2rem; text-align: center; color: #fff; }
      .cta-title { font-size: 3rem; font-weight: 800; margin-bottom: 1.25rem; }
      .cta-desc { font-size: 1.25rem; opacity: 0.9; margin-bottom: 3rem; }
      .cta-btn { background: #FFB612; color: #1B4F72; padding: 1.25rem 2.5rem; border-radius: 15px; font-weight: 800; font-size: 1.25rem; text-decoration: none; display: inline-flex; align-items: center; gap: 0.75rem; transition: transform 0.2s; }
      .cta-btn:hover { transform: scale(1.05); }

      .landing-footer { border-top: 1px solid #f1f5f9; padding: 5rem 1.5rem 2rem; background: #fff; }
      .footer-container { max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; align-items: flex-start; gap: 3rem; margin-bottom: 4rem; }
      @media (max-width: 600px) { .footer-container { flex-direction: column; text-align: center; align-items: center; } }
      .footer-left p { color: #64748b; margin-top: 1rem; font-weight: 500; }
      .footer-links { display: flex; flex-direction: column; gap: 0.75rem; }
      .footer-links a { color: #64748b; text-decoration: none; font-weight: 600; }
      .footer-links a:hover { color: #1B4F72; }
      .footer-bottom { border-top: 1px solid #f1f5f9; padding-top: 2rem; text-align: center; font-size: 0.85rem; color: #94a3b8; }
    ` }} />
  )
}
