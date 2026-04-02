'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  UploadCloud,
  FileText,
  MessageSquare,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ChevronLeft
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

// -- Chat Builder Questions --
const RESUME_QUESTIONS = [

  // STEP 1 — Personal Details
  { id: "q1_name",      step: 1, label: "Personal Details",   question: "What is your full name?",                                              placeholder: "e.g. Amara Osei-Bonsu",                         type: "text",     required: true  },
  { id: "q2_location",  step: 1, label: "Personal Details",   question: "What city and country are you based in?",                              placeholder: "e.g. Cape Town, South Africa",                  type: "text",     required: true  },
  { id: "q3_contact",   step: 1, label: "Personal Details",   question: "What is your email address and phone number?",                         placeholder: "e.g. amara@email.com | 082 345 6789",           type: "text",     required: true  },
  { id: "q4_linkedin",  step: 1, label: "Personal Details",   question: "LinkedIn profile or portfolio URL? (optional)",                        placeholder: "e.g. linkedin.com/in/amara",                    type: "text",     required: false },

  // STEP 2 — Career Positioning
  { id: "q5_target_role", step: 2, label: "Career Goals",     question: "What job title or role are you targeting with this resume?",           placeholder: "e.g. Digital Marketing Manager",                type: "text",     required: true  },
  { id: "q6_industry",    step: 2, label: "Career Goals",     question: "What industry or field are you applying in?",                          placeholder: "e.g. Financial Services, Tech, Retail",         type: "text",     required: true  },

  // STEP 3 — Work Experience
  { id: "q7_recent_job",    step: 3, label: "Work Experience", question: "What is your current or most recent job title and company?",          placeholder: "e.g. Senior Digital Strategist at Ogilvy SA",   type: "text",     required: true  },
  { id: "q8_dates",         step: 3, label: "Work Experience", question: "What were the start and end dates of that role?",                     placeholder: "e.g. March 2021 – Present",                     type: "text",     required: true  },
  { id: "q9_duties",        step: 3, label: "Work Experience", question: "What did you do day-to-day in that role? Don't worry about wording — just tell me what you actually did.",  placeholder: "e.g. I managed social media for 10 brands, ran paid ads, briefed designers, reported to the CMO...",  type: "textarea", required: true  },
  { id: "q10_achievements", step: 3, label: "Work Experience", question: "What did you achieve or accomplish in that role? Any numbers, awards, or results you're proud of?",         placeholder: "e.g. Grew Instagram following by 200K, reduced ad spend by 30%, trained 4 junior staff",             type: "textarea", required: false },
  { id: "q11_previous_exp", step: 3, label: "Work Experience", question: "Any previous jobs? List each with: title, company, dates, and a brief description.",                        placeholder: "e.g. Marketing Assistant at Woolworths (2019–2021): managed email campaigns, assisted with events...", type: "textarea", required: false },

  // STEP 4 — Education
  { id: "q12_education",    step: 4, label: "Education",       question: "What is your highest level of education?",                            placeholder: "e.g. BCom Marketing, National Diploma in IT",  type: "text",     required: true  },
  { id: "q13_institution",  step: 4, label: "Education",       question: "Where did you study and when did you complete it?",                   placeholder: "e.g. University of Cape Town, 2020",            type: "text",     required: true  },
  { id: "q14_certifications", step: 4, label: "Education",     question: "Any other qualifications, short courses, or certifications? (Include online courses)",  placeholder: "e.g. Google Ads Certified (2023), HubSpot Inbound (2022)",  type: "textarea", required: false },

  // STEP 5 — Skills
  { id: "q15_hard_skills",  step: 5, label: "Skills",          question: "What are your top hard skills — tools, software, systems, or technical abilities?",   placeholder: "e.g. Google Ads, Meta Business Suite, HubSpot, Excel, Salesforce",  type: "textarea", required: true  },
  { id: "q16_soft_skills",  step: 5, label: "Skills",          question: "What are your strongest soft skills or personal strengths?",          placeholder: "e.g. Strong communicator, analytical thinker, team leader",  type: "textarea", required: false },
  { id: "q17_languages",    step: 5, label: "Skills",          question: "What languages do you speak and at what level?",                      placeholder: "e.g. English (Fluent), Zulu (Native), French (Basic)",  type: "text",  required: false },

  // STEP 6 — Extras
  { id: "q18_volunteer",  step: 6, label: "Additional Info",   question: "Any volunteer work, community involvement, or extracurriculars worth mentioning?",  placeholder: "e.g. Mentored youth at Code for Cape Town, coached school soccer team",  type: "textarea", required: false },
  { id: "q19_awards",     step: 6, label: "Additional Info",   question: "Any awards, recognitions, or special achievements?",                  placeholder: "e.g. Employee of the Month x3, Top Sales Rep Q2 2023",  type: "textarea", required: false },
  { id: "q20_additional", step: 6, label: "Additional Info",   question: "Anything else you want included that we haven't covered?",            placeholder: "e.g. Open to relocation, available immediately, completing CIMA Part 1",  type: "textarea", required: false },
];

export default function OnboardingPage() {
  const [pathSelection, setPathSelection] = useState<'none' | 'upload' | 'build'>('none')
  
  return (
    <div className="onboarding-container">
      <header className="onboarding-header">
        <div className="logo-container">
          <div className="logo-icon">P</div>
          <span className="logo-text">PHAKAMA</span>
        </div>
        {pathSelection !== 'none' && (
          <button 
            className="back-button"
            onClick={() => setPathSelection('none')}
          >
            <ChevronLeft size={18} />
            Back to choices
          </button>
        )}
      </header>

      <main className="onboarding-main">
        {pathSelection === 'none' && (
          <div className="path-selection-view">
            <h1 className="title">Let&apos;s get your CV ready</h1>
            <p className="subtitle">Choose how you want to start building your professional profile.</p>

            <div className="path-cards">
              {/* PATH A */}
              <button 
                className="path-card" 
                onClick={() => setPathSelection('upload')}
              >
                <div className="path-icon-wrapper blue">
                  <UploadCloud size={28} />
                </div>
                <h2 className="path-card-title">I have a CV</h2>
                <p className="path-card-desc">Upload your existing document (PDF or Word) and we&apos;ll extract your details.</p>
                <div className="path-card-arrow">
                  <ArrowRight size={20} />
                </div>
              </button>

              {/* PATH B */}
              <button 
                className="path-card" 
                onClick={() => setPathSelection('build')}
              >
                <div className="path-icon-wrapper sa-green">
                  <MessageSquare size={28} />
                </div>
                <h2 className="path-card-title">Build my CV with AI</h2>
                <p className="path-card-desc">Answer a few simple questions in our chat builder to generate a professional CV.</p>
                <div className="path-card-arrow">
                  <ArrowRight size={20} />
                </div>
              </button>
            </div>
          </div>
        )}

        {pathSelection === 'upload' && <UploadPathView />}
        {pathSelection === 'build' && <MultiStepBuilderView />}
      </main>

      <OnboardingStyles />
    </div>
  )
}

// ============================================
// PATH A: UPLOAD CV
// ============================================
function UploadPathView() {
  const router = useRouter()
  const supabase = createClient()
  
  const [dragActive, setDragActive] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [extractedText, setExtractedText] = useState('')
  const [status, setStatus] = useState<'idle' | 'extracting' | 'preview' | 'saving'>('idle')
  const [error, setError] = useState<string | null>(null)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0])
    }
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0])
    }
  }

  const processFile = async (selectedFile: File) => {
    const validTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
    if (!validTypes.includes(selectedFile.type) && !selectedFile.name.endsWith('.docx')) {
      setError("Please upload a PDF or strict .docx file.")
      return
    }
    setError(null)
    setFile(selectedFile)
    setStatus('extracting')

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const res = await fetch('/api/extract-cv', {
        method: 'POST',
        body: formData,
      })
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to extract text.')
      }

      setExtractedText(data.text)
      setStatus('preview')
    } catch (err: any) {
      setError(err.message)
      setStatus('idle')
      setFile(null)
    }
  }

  const handleSave = async () => {
    setStatus('saving')
    setError(null)
    
    // Get current user id
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("You must be logged in.")
      setStatus('preview')
      return
    }

    // Save to db
    const { error: dbError } = await supabase
      .from('resumes')
      .insert({
        user_id: user.id,
        raw_text: extractedText,
      })

    if (dbError) {
      setError(dbError.message)
      setStatus('preview')
      return
    }

    router.push('/dashboard')
  }

  if (status === 'preview' || status === 'saving') {
    return (
      <div className="preview-container slide-in">
        <div className="preview-header">
          <h2>Review your details</h2>
          <p>We've extracted the text. You can edit any mistakes before saving.</p>
        </div>
        
        {error && <div className="error-banner">{error}</div>}

        <textarea 
          className="preview-textarea"
          value={extractedText}
          onChange={(e) => setExtractedText(e.target.value)}
          disabled={status === 'saving'}
        />

        <div className="preview-actions">
          <button 
            className="btn-secondary" 
            onClick={() => { setStatus('idle'); setFile(null); setExtractedText(''); }}
            disabled={status === 'saving'}
          >
            Upload a different file
          </button>
          <button 
            className="btn-primary"
            onClick={handleSave}
            disabled={status === 'saving'}
          >
            {status === 'saving' ? <><Loader2 size={16} className="spin" /> Saving...</> : 'Save & Continue'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="upload-container slide-in">
      <h2 className="title">Upload your CV</h2>
      <p className="subtitle">We support .pdf and .docx files.</p>

      {error && <div className="error-banner">{error}</div>}

      <div 
        className={`dropzone ${dragActive ? 'active' : ''} ${status === 'extracting' ? 'extracting' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input 
          type="file" 
          id="cv-upload" 
          accept=".pdf,.docx" 
          className="hidden-input"
          onChange={handleFileInput}
          disabled={status === 'extracting'}
        />
        
        {status === 'extracting' ? (
          <div className="extracting-state">
            <Loader2 size={40} className="spin text-brand-blue" />
            <p>Reading your document...</p>
          </div>
        ) : (
          <label htmlFor="cv-upload" className="dropzone-label">
            <div className="drop-icon">
              <FileText size={48} />
            </div>
            <h3>Click to upload or drag and drop</h3>
            <p>PDF or Word document (max 10MB)</p>
          </label>
        )}
      </div>
    </div>
  )
}

// ============================================
// PATH B: CHAT BUILDER
// ============================================
// ============================================
// PATH B: MULTI-STEP BUILDER
// ============================================
function MultiStepBuilderView() {
  const router = useRouter()
  const supabase = createClient()

  const [currentStep, setCurrentStep] = useState(1)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [status, setStatus] = useState<'idle' | 'generating' | 'preview' | 'saving'>('idle')
  const [resumeData, setResumeData] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const steps = [1, 2, 3, 4, 5, 6]
  const currentQuestions = RESUME_QUESTIONS.filter(q => q.step === currentStep)

  const handleInputChange = (id: string, value: string) => {
    setAnswers(prev => ({ ...prev, [id]: value }))
  }

  const handleNext = () => {
    // Basic validation
    const missing = currentQuestions.find(q => q.required && !answers[q.id]?.trim())
    if (missing) {
      setError(`Please answer: ${missing.question}`)
      return
    }
    setError(null)
    if (currentStep < 6) {
      setCurrentStep(s => s + 1)
    } else {
      generateResume()
    }
  }

  const generateResume = async () => {
    setStatus('generating')
    setError(null)
    
    try {
      const res = await fetch('/api/build-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers })
      })
      const data = await res.json()
      
      if (!res.ok) {
        // Automatically retry once if JSON parsing failed
        throw new Error(data.error || 'Failed to generate CV')
      }

      setResumeData(data.resume)
      setStatus('preview')
    } catch (err: any) {
      setError(err.message)
      setStatus('idle')
    }
  }

  const handleSave = async () => {
    setStatus('saving')
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("Please log in to save your CV.")
      setStatus('preview')
      return
    }

    const { error: dbError } = await supabase.from('resumes').insert({
      user_id: user.id,
      raw_text: JSON.stringify(resumeData),
    })

    if (dbError) {
      setError(dbError.message)
      setStatus('preview')
      return
    }

    router.push('/dashboard')
  }

  const handleDownload = () => {
    const backupTitle = document.title;
    document.title = `${resumeData?.name || 'Resume'} - Phakama.pdf`;
    window.print();
    document.title = backupTitle;
  }

  if (status === 'generating') {
    return (
      <div className="building-state slide-in">
        <Loader2 size={64} className="spin text-brand-blue" />
        <h2>Claude is writing your resume...</h2>
        <p>This usually takes 8-15 seconds. We are structuring your experience for maximum impact.</p>
      </div>
    )
  }

  if (status === 'preview' || status === 'saving') {
    return (
      <div className="preview-container slide-in">
        <div className="preview-header">
          <h2>Your ATS-Optimized Resume is Ready</h2>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'center' }}>
             <button className="btn-secondary" onClick={() => { setStatus('idle'); setCurrentStep(1); }} disabled={status === 'saving'}>Edit Answers</button>
             <button className="btn-secondary" onClick={generateResume} disabled={status === 'saving'}>Regenerate</button>
             <button className="btn-secondary" onClick={handleDownload} disabled={status === 'saving'}>Download PDF</button>
             <button className="btn-primary" onClick={handleSave} disabled={status === 'saving'}>
              {status === 'saving' ? <><Loader2 size={16} className="spin" /> Saving...</> : 'Save to Dashboard'}
             </button>
          </div>
        </div>
        
        {error && <div className="error-banner">{error}</div>}

        <div className="resume-canvas-wrapper" style={{ marginTop: '2rem' }}>
          <div className="resume-canvas" contentEditable suppressContentEditableWarning>
            {resumeData && (
              <>
                <div className="resume-head">
                  <h1>{resumeData.name}</h1>
                  <h2>{resumeData.title}</h2>
                  <p>{resumeData.contact} {resumeData.linkedin ? `| ${resumeData.linkedin}` : ''}</p>
                </div>
                
                {resumeData.summary && (
                  <div className="resume-section">
                    <h3>Professional Summary</h3>
                    <p>{resumeData.summary}</p>
                  </div>
                )}

                {resumeData.experience && resumeData.experience.length > 0 && (
                  <div className="resume-section">
                    <h3>Experience</h3>
                    {resumeData.experience.map((exp: any, i: number) => (
                      <div className="resume-job" key={i}>
                        <div className="job-header">
                          <div className="job-title-co"><strong>{exp.title}</strong>, {exp.company}</div>
                          <div className="job-dates">{exp.dates}</div>
                        </div>
                        <ul className="job-bullets">
                          {exp.bullets.map((b: string, j: number) => (
                            <li key={j}>{b}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {resumeData.skills && resumeData.skills.length > 0 && (
                  <div className="resume-section">
                    <h3>Key Skills</h3>
                    <div className="resume-skills-grid">
                      {resumeData.skills.map((sk: any, i: number) => (
                        <div className="skill-cat" key={i}>
                          <strong>{sk.category}:</strong> {sk.items}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {resumeData.education && resumeData.education.length > 0 && (
                  <div className="resume-section">
                    <h3>Education</h3>
                    {resumeData.education.map((ed: any, i: number) => (
                      <div className="resume-edu" key={i}>
                        <strong>{ed.degree}</strong>, {ed.institution} <span className="job-dates" style={{float: 'right'}}>{ed.year}</span>
                      </div>
                    ))}
                  </div>
                )}

                {resumeData.certifications && resumeData.certifications.length > 0 && (
                  <div className="resume-section">
                    <h3>Certifications</h3>
                    <p>{resumeData.certifications.join(', ')}</p>
                  </div>
                )}

                {resumeData.languages && resumeData.languages.length > 0 && (
                  <div className="resume-section">
                    <h3>Languages</h3>
                    <p>{resumeData.languages.join(', ')}</p>
                  </div>
                )}

                {resumeData.additional && (
                  <div className="resume-section">
                    <h3>Additional Value</h3>
                    <p>{resumeData.additional}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Multi-step Builder Interface
  return (
    <div className="builder-container slide-in">
      <div className="progress-bar-container">
         <div className="progress-steps-label">Step {currentStep} of {steps.length}: {currentQuestions[0]?.label}</div>
         <div className="progress-track">
           <div className="progress-fill" style={{ width: `${(currentStep / steps.length) * 100}%` }}></div>
         </div>
      </div>

      <div className="builder-form">
        {error && <div className="error-banner">{error}</div>}

        {currentQuestions.map(q => (
          <div className="form-group" key={q.id}>
            <label>
              {q.question}
              {!q.required && <span className="optional-badge">Optional</span>}
            </label>
            {q.hint && <p className="form-hint">💡 {q.hint}</p>}
            
            {q.type === 'textarea' ? (
              <textarea 
                placeholder={q.placeholder}
                value={answers[q.id] || ''}
                onChange={e => handleInputChange(q.id, e.target.value)}
                rows={4}
              />
            ) : (
              <input 
                type="text"
                placeholder={q.placeholder}
                value={answers[q.id] || ''}
                onChange={e => handleInputChange(q.id, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      <div className="builder-actions">
        {currentStep > 1 ? (
           <button className="btn-secondary" onClick={() => setCurrentStep(prev => prev - 1)}>Back</button>
        ) : <div></div>}
        
        <button className="btn-primary" onClick={handleNext}>
          {currentStep === 6 ? 'Generate Resume ✨' : 'Next'}
        </button>
      </div>
    </div>
  )
}

// ============================================
// STYLES
// ============================================
function OnboardingStyles() {
  return (
    <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
      .onboarding-container {
        min-height: 100vh;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
        color: #0f172a;
      }
      .onboarding-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 1.5rem 2rem;
        background: #fff;
        border-bottom: 1px solid #e2e8f0;
        box-shadow: 0 1px 2px rgba(0,0,0,0.02);
      }
      .logo-container {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }
      .logo-icon {
        width: 36px;
        height: 36px;
        background: #10b981;
        color: white;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 1.2rem;
      }
      .logo-text {
        font-weight: 800;
        font-size: 1.25rem;
        letter-spacing: 0.5px;
        color: #0f172a;
      }
      .back-button {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: #64748b;
        font-weight: 500;
        background: none;
        border: none;
        cursor: pointer;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        transition: all 0.2s;
      }
      .back-button:hover {
        background: #f1f5f9;
        color: #0f172a;
      }

      .onboarding-main {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 3rem 1rem;
        max-width: 1000px;
        margin: 0 auto;
        width: 100%;
      }

      .title {
        font-size: 2.5rem;
        font-weight: 800;
        color: #0f172a;
        margin-bottom: 0.5rem;
        text-align: center;
        letter-spacing: -0.02em;
      }
      .subtitle {
        font-size: 1.1rem;
        color: #64748b;
        text-align: center;
        margin-bottom: 3rem;
      }

      /* Path Selection */
      .path-selection-view {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .path-cards {
        display: grid;
        grid-template-columns: 1fr;
        gap: 1.5rem;
        width: 100%;
        max-width: 800px;
      }
      @media (min-width: 768px) {
        .path-cards {
          grid-template-columns: 1fr 1fr;
        }
      }
      .path-card {
        background: white;
        border: 2px solid #e2e8f0;
        border-radius: 16px;
        padding: 2rem;
        text-align: left;
        cursor: pointer;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        display: flex;
        flex-direction: column;
        position: relative;
        overflow: hidden;
      }
      .path-card:hover {
        border-color: #10b981;
        box-shadow: 0 10px 25px rgba(16, 185, 129, 0.1);
        transform: translateY(-4px);
      }
      .path-icon-wrapper {
        width: 64px;
        height: 64px;
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 1.5rem;
      }
      .path-icon-wrapper.blue { background: #e0f2fe; color: #0284c7; }
      .path-icon-wrapper.sa-green { background: #d1fae5; color: #059669; }
      
      .path-card-title {
        font-size: 1.25rem;
        font-weight: 700;
        margin-bottom: 0.75rem;
        color: #0f172a;
      }
      .path-card-desc {
        color: #64748b;
        line-height: 1.6;
        font-size: 0.95rem;
      }
      .path-card-arrow {
        position: absolute;
        bottom: 2rem;
        right: 2rem;
        color: #cbd5e1;
        transition: all 0.3s;
      }
      .path-card:hover .path-card-arrow {
        color: #10b981;
        transform: translateX(4px);
      }

      /* Uploader View */
      .upload-container { width: 100%; max-width: 600px; text-align: center; }
      .dropzone {
        border: 2px dashed #cbd5e1;
        border-radius: 16px;
        background: #fff;
        padding: 3rem 2rem;
        transition: all 0.2s;
        position: relative;
      }
      .dropzone.active {
        border-color: #10b981;
        background: #f0fdf4;
      }
      .dropzone.extracting {
        border-style: solid;
        border-color: #e2e8f0;
      }
      .hidden-input {
        position: absolute; width: 100%; height: 100%; top: 0; left: 0; opacity: 0; cursor: pointer;
      }
      .drop-icon {
        color: #94a3b8; margin-bottom: 1rem; display: flex; justify-content: center;
      }
      .dropzone-label h3 { font-size: 1.1rem; font-weight: 600; margin-bottom: 0.5rem; }
      .dropzone-label p { color: #64748b; font-size: 0.9rem; }
      
      .extracting-state {
        display: flex; flex-direction: column; align-items: center; gap: 1rem; color: #0f172a; font-weight: 500;
      }

      /* MULTI STEP BUILDER VIEW */
      .builder-container {
        width: 100%;
        max-width: 760px;
        background: #fff;
        border-radius: 16px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.05);
        padding: 2.5rem;
      }
      .progress-bar-container {
        margin-bottom: 2rem;
      }
      .progress-steps-label {
        font-weight: 600;
        font-size: 0.95rem;
        color: #64748b;
        margin-bottom: 0.75rem;
      }
      .progress-track {
        height: 8px;
        background: #e2e8f0;
        border-radius: 4px;
        overflow: hidden;
      }
      .progress-fill {
        height: 100%;
        background: #10b981;
        border-radius: 4px;
        transition: width 0.4s ease;
      }

      .builder-form .form-group {
        margin-bottom: 1.5rem;
        text-align: left;
      }
      .builder-form label {
        display: block;
        font-weight: 700;
        color: #0f172a;
        margin-bottom: 0.4rem;
      }
      .optional-badge {
        font-size: 0.75rem;
        background: #f1f5f9;
        color: #64748b;
        padding: 2px 6px;
        border-radius: 4px;
        margin-left: 8px;
        font-weight: 500;
        display: inline-block;
      }
      .form-hint {
        font-size: 0.85rem;
        color: #64748b;
        margin-bottom: 0.5rem;
        font-style: italic;
      }
      .builder-form input, .builder-form textarea {
        width: 100%;
        padding: 0.75rem 1rem;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        font-family: inherit;
        font-size: 1rem;
        outline: none;
        transition: border-color 0.2s;
      }
      .builder-form input:focus, .builder-form textarea:focus {
        border-color: #10b981;
      }

      .builder-actions {
        display: flex;
        justify-content: space-between;
        margin-top: 2.5rem;
      }

      /* Preview & Building State */
      .building-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1.5rem;
        padding: 4rem 2rem;
        text-align: center;
      }
      
      .preview-container {
        width: 100%;
        max-width: 1000px;
      }
      .preview-header {
        background: white;
        padding: 2rem;
        border-radius: 12px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        text-align: center;
      }
      
      /* RESUME HTML DESIGN RULES */
      .resume-canvas-wrapper {
        background: #fff;
        padding: 40px;
        border-radius: 8px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.08);
      }
      @media print {
        body * { visibility: hidden; }
        .resume-canvas-wrapper, .resume-canvas-wrapper * { visibility: visible; }
        .resume-canvas-wrapper {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          box-shadow: none;
          padding: 0;
          margin: 0;
        }
      }

      .resume-canvas {
        max-width: 760px;
        margin: 0 auto;
        font-family: Georgia, serif;
        color: #1f2937;
        line-height: 1.6;
        outline: none;
        text-align: left;
      }
      .resume-canvas:focus {
        outline: 2px dashed #cbd5e1;
      }
      .resume-head {
        text-align: center;
        margin-bottom: 2rem;
      }
      .resume-head h1 {
        font-family: system-ui, sans-serif;
        font-size: 28px;
        font-weight: 700;
        margin: 0 0 4px 0;
        color: #1B4F72; /* Navy accent */
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      .resume-head h2 {
        font-family: system-ui, sans-serif;
        font-size: 16px;
        margin: 0 0 8px 0;
        color: #4b5563;
        font-weight: 500;
      }
      .resume-head p {
        font-family: system-ui, sans-serif;
        font-size: 14px;
        color: #6b7280;
        margin: 0;
      }
      .resume-section {
        margin-bottom: 1.5rem;
      }
      .resume-section h3 {
        font-family: system-ui, sans-serif;
        font-size: 14px;
        text-transform: uppercase;
        letter-spacing: 1.5px;
        color: #1B4F72;
        border-bottom: 2px solid #1B4F72;
        padding-bottom: 6px;
        margin-bottom: 12px;
      }
      .job-header {
        display: flex;
        justify-content: space-between;
        align-items:baseline;
        margin-bottom: 4px;
      }
      .job-title-co strong {
        color: #1f2937;
      }
      .job-title-co {
        color: #1B4F72;
      }
      .job-dates {
        font-size: 14px;
        color: #6b7280;
        font-style: italic;
      }
      .job-bullets {
        margin: 0 0 16px 0;
        padding-left: 20px;
        list-style: none;
      }
      .job-bullets li {
        margin-bottom: 6px;
        position: relative;
      }
      .job-bullets li::before {
        content: '▸';
        color: #1B4F72;
        position: absolute;
        left: -18px;
        font-weight: bold;
      }
      .resume-skills-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        font-size: 15px;
      }
      .skill-cat strong {
        color: #1f2937;
      }
      .resume-edu {
        margin-bottom: 8px;
      }

      /* Shared components */
      .error-banner {
        background: #fef2f2;
        color: #ef4444;
        padding: 1rem;
        border-radius: 8px;
        margin-bottom: 1.5rem;
        border: 1px solid #fee2e2;
        text-align: center;
        font-weight: 500;
      }
      .btn-primary {
        background: #0f172a;
        color: white;
        border: none;
        padding: 0.75rem 1.5rem;
        border-radius: 8px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        transition: all 0.2s;
      }
      .btn-primary:active { transform: scale(0.98); }
      .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }
      .btn-primary:hover:not(:disabled) { background: #1e293b; }
      
      .btn-secondary {
        background: #fff;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        padding: 0.75rem 1.5rem;
        border-radius: 8px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
      }
      .btn-secondary:hover:not(:disabled) { background: #f8fafc; border-color: #94a3b8; }
      .btn-secondary:disabled { opacity: 0.5; cursor: not-allowed; }

      .spin { animation: spin 1s linear infinite; }
      @keyframes spin { 100% { transform: rotate(360deg); } }
      .slide-in { animation: slideIn 0.4s ease-out forwards; }
      @keyframes slideIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
    ` }} />
  )
}
