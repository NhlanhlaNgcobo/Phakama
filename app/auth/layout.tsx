import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Phakama – Authentication',
  description: 'Sign in or create your Phakama account',
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      {/* SA-flag top accent bar */}
      <div className="sa-flag-bar">
        <span style={{ background: '#007A4D' }} />
        <span style={{ background: '#FFB612' }} />
        <span style={{ background: '#DE3831' }} />
        <span style={{ background: '#2E86AB' }} />
      </div>

      <main className="auth-main">{children}</main>

      {/* Bottom tagline */}
      <p className="auth-footer">
        Built for South African job seekers 🇿🇦
      </p>

      <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
        .auth-shell {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          background: linear-gradient(135deg, #1B4F72 0%, #2E86AB 60%, #1a3a55 100%);
        }
        .sa-flag-bar {
          width: 100%;
          height: 5px;
          display: flex;
        }
        .sa-flag-bar span {
          flex: 1;
        }
        .auth-main {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          padding: 2rem 1rem;
        }
        .auth-footer {
          color: rgba(255,255,255,0.5);
          font-size: 0.8rem;
          padding: 1rem;
          letter-spacing: 0.02em;
        }
      ` }} />
    </div>
  )
}
