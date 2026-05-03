import type { Metadata } from 'next'
import { BrandLogo } from '@/components/brand-logo'

export const metadata: Metadata = {
  title: 'Zivuse Authentication',
  description: 'Sign in or create your Zivuse account',
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-slate-100 lg:grid-cols-[1.04fr_0.96fr]">
      <section className="hidden bg-[radial-gradient(circle_at_top,_rgba(37,99,235,0.22),_transparent_28rem),linear-gradient(180deg,_#17253b,_#22324f)] px-12 py-14 text-white lg:flex lg:flex-col">
        <BrandLogo size="lg" theme="light" />

        <div className="mt-20 max-w-xl">
          <p className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/80">
            Calm, modern, recruiter-friendly
          </p>
          <h1 className="mt-8 text-5xl font-bold leading-[1.04]">
            A more structured way to manage your job search from base CV to download-ready pack.
          </h1>
          <p className="mt-6 text-lg leading-8 text-white/72">
            Zivuse gives South African job seekers a cleaner workflow for profile setup, generation jobs, and polished application output.
          </p>
        </div>

        <div className="mt-auto rounded-[2rem] border border-white/10 bg-white/5 p-6 backdrop-blur">
          <div className="grid gap-4 text-sm text-white/78">
            <div className="flex items-center justify-between">
              <span>Base CV workflow</span>
              <span className="rounded-full bg-emerald-400/15 px-3 py-1 font-semibold text-emerald-200">Ready first</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Generation jobs</span>
              <span>Tracked with status</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Audience</span>
              <span>South African job seekers</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Demo workspace</span>
              <span>Available for testing</span>
            </div>
          </div>
        </div>
      </section>

      <main className="flex min-h-screen items-center justify-center px-6 py-10">{children}</main>
    </div>
  )
}
