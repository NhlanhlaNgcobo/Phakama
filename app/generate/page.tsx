'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, CheckCircle2, AlertCircle, FileArchive, ArrowLeft, Download, ListChecks } from 'lucide-react'

interface GenerateState {
  stepText: string
  pct: number
  isComplete: boolean
  error: string | null
  zipUrl: string | null
  stats: {
    resumeCount: number
    coverLetterCount: number
    jobCount: number
  } | null
}

export default function GeneratePage() {
  const router = useRouter()
  const hasStartedRef = useRef(false)
  
  const [state, setState] = useState<GenerateState>({
    stepText: 'Initialising your application engine...',
    pct: 0,
    isComplete: false,
    error: null,
    zipUrl: null,
    stats: null
  })

  useEffect(() => {
    if (hasStartedRef.current) return
    hasStartedRef.current = true

    const rawParams = sessionStorage.getItem('phakama_gen_params')
    if (!rawParams) {
      setState(prev => ({ ...prev, error: 'No generation parameters found. Please start from the dashboard.' }))
      return
    }

    try {
      const params = JSON.parse(rawParams)
      startGeneration(params)
    } catch (err) {
      setState(prev => ({ ...prev, error: 'Failed to parse generation parameters.' }))
    }
  }, [])

  const startGeneration = async (params: any) => {
    try {
      const response = await fetch('/api/orchestrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      })

      if (!response.body) {
        throw new Error('ReadableStream not supported by browser or no body returned.')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let buffer = ''

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const events = buffer.split('\\n\\n')
        buffer = events.pop() || ''

        for (const ev of events) {
          const lines = ev.split('\\n')
          let eventName = ''
          let eventData = ''
          for (const line of lines) {
            if (line.startsWith('event: ')) eventName = line.substring(7)
            if (line.startsWith('data: ')) eventData = line.substring(6)
          }

          if (eventName && eventData) {
            try {
              const parsed = JSON.parse(eventData)

              if (eventName === 'progress') {
                setState(prev => ({
                  ...prev,
                  stepText: parsed.step,
                  pct: parsed.pct
                }))
              } else if (eventName === 'complete') {
                setState(prev => ({
                  ...prev,
                  isComplete: true,
                  zipUrl: parsed.zipUrl,
                  stats: {
                    resumeCount: parsed.resumeCount,
                    coverLetterCount: parsed.coverLetterCount,
                    jobCount: parsed.jobCount
                  }
                }))
                sessionStorage.removeItem('phakama_gen_params')
              } else if (eventName === 'error') {
                setState(prev => ({ ...prev, error: parsed.message }))
              }
            } catch (e) {
              console.error('Failed to parse SSE JSON', e)
            }
          }
        }
      }
    } catch (err: any) {
      setState(prev => ({ ...prev, error: err.message || 'Connection failed' }))
    }
  }

  // Helper to get formatted date
  const todayDate = new Date().toLocaleDateString('en-ZA', {
    day: 'numeric', month: 'long', year: 'numeric'
  })

  return (
    <div className="gen-bg">
      <div className="gen-container">
        
        {/* LOGO Header */}
        <div className="gen-logo" onClick={() => router.push('/dashboard')} style={{ cursor: 'pointer' }}>
          <div className="logo-icon">P</div>
          <span className="logo-text">PHAKAMA</span>
        </div>

        {/* ERROR STATE */}
        {state.error ? (
          <div className="card error-card">
            <AlertCircle size={48} className="icon-error" />
            <h1 className="title">Generation Failed</h1>
            <p className="desc text-error">{state.error}</p>
            <button className="btn-secondary mt-4" onClick={() => router.push('/dashboard')}>
              <ArrowLeft size={16} /> Back to Dashboard
            </button>
          </div>

        ) : !state.isComplete ? (
          
          /* PROCESSING STATE */
          <div className="card progress-card">
            <div className="progress-header">
              <Loader2 size={32} className="icon-spin text-brand" />
              <h1 className="title">Building your future...</h1>
              <p className="desc">Please do not refresh or close this tab.</p>
            </div>

            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{ width: `${state.pct}%` }} />
            </div>

            <div className="step-info">
              <span className="step-text">{state.stepText}</span>
              <span className="step-pct">{state.pct}%</span>
            </div>
          </div>

        ) : (

          /* SUCCESS STATE */
          <div className="card success-card">
            <div className="success-icon-wrap">
              <CheckCircle2 size={56} className="icon-success" />
            </div>
            
            <h1 className="title success-title">
              Your {state.stats?.resumeCount || 10} applications are ready!
            </h1>
            <p className="desc">
              We've created tailored resumes, written your cover letters, and found open jobs perfectly suited for you.
            </p>

            <div className="summary-box">
              <div className="summary-row">
                <FileArchive size={18} className="text-brand" />
                <strong>{state.stats?.resumeCount} Resumes</strong>
              </div>
              <div className="summary-divider" />
              <div className="summary-row">
                <FileArchive size={18} className="text-brand" />
                <strong>{state.stats?.coverLetterCount} Cover Letters</strong>
              </div>
              <div className="summary-divider" />
              <div className="summary-row">
                <ListChecks size={18} className="text-brand" />
                <strong>{state.stats?.jobCount} Job Listings</strong>
              </div>
              <div className="summary-divider" />
              <div className="summary-row text-muted" style={{ fontSize: '0.9rem' }}>
                {todayDate}
              </div>
            </div>

            <div className="actions">
              {state.zipUrl && (
                <a href={state.zipUrl} download className="btn-primary dl-btn">
                  <Download size={20} /> Download ZIP File
                </a>
              )}
              
              <div className="secondary-actions">
                <button className="btn-secondary" onClick={() => router.push('/dashboard')}>
                  Generate Another Batch
                </button>
                <button className="btn-secondary mt-2" onClick={() => router.push('/dashboard')}>
                  Go to Dashboard
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
      <GenStyles />
    </div>
  )
}

function GenStyles() {
  return (
    <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, -apple-system, sans-serif; }
      
      .gen-bg {
        min-height: 100vh;
        background: radial-gradient(circle at top, #1B4F72, #0d283a);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        padding: 2rem 1rem;
      }
      
      .gen-container {
        width: 100%; max-width: 600px;
        display: flex; flex-direction: column; align-items: center; gap: 2rem;
      }

      .gen-logo {
        display: flex; align-items: center; gap: 0.6rem; margin-bottom: 1rem;
      }
      .logo-icon {
        width: 40px; height: 40px; border-radius: 10px;
        background: #fff; color: #1B4F72; font-weight: 800; font-size: 1.25rem;
        display: flex; align-items: center; justify-content: center;
      }
      .logo-text { font-size: 1.2rem; font-weight: 800; letter-spacing: 0.15em; color: #fff; }

      .card {
        background: #fff; border-radius: 1.5rem;
        width: 100%; padding: 3rem 2.5rem;
        box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        text-align: center;
      }

      .title { font-size: 1.75rem; font-weight: 800; color: #0f172a; margin: 1rem 0 0.5rem; }
      .desc { font-size: 1.05rem; color: #64748b; margin: 0 0 2rem; line-height: 1.5; }

      /* Progress */
      .progress-header { margin-bottom: 2.5rem; }
      .icon-spin { animation: spin 2s linear infinite; display: inline-block; }
      @keyframes spin { 100% { transform: rotate(360deg); } }

      .progress-bar-container {
        width: 100%; height: 12px; background: #e2e8f0;
        border-radius: 99px; overflow: hidden; margin-bottom: 1rem;
      }
      .progress-bar-fill {
        height: 100%; background: linear-gradient(90deg, #2E86AB, #007A4D);
        border-radius: 99px; transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      }
      
      .step-info {
        display: flex; justify-content: space-between; align-items: center;
        font-size: 0.95rem; font-weight: 600; color: #475569;
      }
      .step-text { text-align: left; }
      .step-pct { color: #1B4F72; }

      /* Status Icons */
      .text-brand { color: #2E86AB; }
      .text-error { color: #dc2626; }
      .icon-error { color: #dc2626; margin: 0 auto; }
      
      .success-icon-wrap {
        width: 90px; height: 90px; border-radius: 50%;
        background: #dcfce7; color: #007A4D; margin: 0 auto;
        display: flex; align-items: center; justify-content: center;
      }
      .success-title { color: #007A4D; }

      /* Summary Box */
      .summary-box {
        background: #f8fafc; border: 1.5px solid #e2e8f0;
        border-radius: 1rem; padding: 1.25rem; margin-bottom: 2.5rem;
        display: flex; flex-direction: column; gap: 0.75rem; text-align: left;
      }
      .summary-row {
        display: flex; align-items: center; gap: 0.75rem;
        font-size: 1rem; color: #334155;
      }
      .summary-divider { height: 1px; background: #e2e8f0; width: 100%; }
      .text-muted { color: #94a3b8; }

      /* Buttons */
      .actions { display: flex; flex-direction: column; gap: 1rem; }
      .secondary-actions { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 1rem; }

      .btn-primary {
        display: flex; align-items: center; justify-content: center; gap: 0.5rem;
        background: linear-gradient(135deg, #007A4D, #005a38); color: #fff;
        font-weight: 800; font-size: 1.15rem; padding: 1.25rem 2rem;
        border-radius: 1rem; border: none; cursor: pointer; text-decoration: none;
        box-shadow: 0 4px 15px rgba(0,122,77,0.3); transition: all 0.2s; width: 100%;
      }
      .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(0,122,77,0.4); }

      .btn-secondary {
        display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
        background: #f1f5f9; color: #475569;
        font-weight: 700; font-size: 1rem; padding: 1rem 1.5rem;
        border-radius: 0.85rem; border: 1.5px solid #e2e8f0; cursor: pointer;
        transition: all 0.2s; width: 100%; text-decoration: none;
      }
      .btn-secondary:hover { background: #e2e8f0; color: #1B4F72; border-color: #cbd5e1; }
      .mt-4 { margin-top: 1.5rem; }
      .mt-2 { margin-top: 0.5rem; }

      @media (max-width: 600px) {
        .card { padding: 2.5rem 1.5rem; border-radius: 1.25rem; }
        .title { font-size: 1.5rem; }
        .btn-primary { font-size: 1.05rem; padding: 1rem 1.5rem; }
      }
    ` }} />
  )
}
