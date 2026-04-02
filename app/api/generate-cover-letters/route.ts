import { NextRequest, NextResponse } from 'next/server'
import type {
  GenerateCoverLettersRequest,
  GeneratedResume,
  JobType,
  ModelPreference,
} from '@/lib/supabase/types'

// ── Model IDs ────────────────────────────────────────────────────────────────
const ANTHROPIC_MODELS: Record<ModelPreference, string> = {
  sonnet: 'claude-sonnet-4-5',
  opus:   'claude-opus-4-5',
}

// ── System prompt (shared across all role calls) ─────────────────────────────
const SYSTEM_PROMPT = `You are an expert South African cover letter writer. You write compelling, personalised cover letters that feel human and genuine. You understand South African corporate culture, the importance of Ubuntu, and what local hiring managers respond to. Never use generic phrases like 'I am writing to apply for'. Write in a warm, confident, professional South African English tone.`

// ── Helper to calculate years of experience ──────────────────────────────────
function calculateYearsOfExperience(experience: GeneratedResume['experience']): string {
  if (!experience || experience.length === 0) return '0 years'
  
  // Since we only have generalized strings like "2018 - Present" or "Jan 2020 - Dec 2022",
  // we'll try a rough heuristic, but realistically it's safer to just return a summary string
  // if exact parsing is difficult. Let's do a basic extraction.
  let startYear = new Date().getFullYear()
  let endYear = new Date().getFullYear()
  
  for (const exp of experience) {
    const dates = exp.dates.match(/\d{4}/g)
    if (dates) {
      const min = Math.min(...dates.map(Number))
      if (min < startYear) startYear = min
    }
  }
  
  const years = endYear - startYear
  if (years <= 0) return '<1 year'
  return `${years}+ years`
}

// ── Build user prompt for a single role ──────────────────────────────────────
function buildUserPrompt(
  resume: GeneratedResume,
  jobRole: string,
  jobType: JobType,
  location: string,
  userName: string
): string {
  const mostRecentRole = resume.experience && resume.experience.length > 0 ? resume.experience[0] : null
  const mostRecentTitle = mostRecentRole ? mostRecentRole.title : 'N/A'
  const mostRecentCompany = mostRecentRole ? mostRecentRole.company : 'N/A'
  const skills = resume.skills ? resume.skills.join(', ') : 'N/A'
  const yearsOfExperience = calculateYearsOfExperience(resume.experience)

  return `Write a tailored cover letter for this applicant applying for a ${jobRole} position. Job type: ${jobType}. Location preference: ${location}.

Applicant profile (from their CV):
- Name: ${resume.name || userName}
- Summary: ${resume.summary || 'N/A'}
- Most recent role: ${mostRecentTitle} at ${mostRecentCompany}
- Key skills: ${skills}
- Years of experience: ${yearsOfExperience}

Instructions:
1. Opening paragraph: Hook the reader immediately — reference something specific about the industry or role, not generic filler
2. Second paragraph: Highlight 2-3 most relevant achievements from their experience that directly match ${jobRole}
3. Third paragraph: Show genuine enthusiasm for ${jobRole} and explain why this career path makes sense for them
4. Fourth paragraph: If ${jobType} is remote, briefly mention their ability to work effectively remotely
5. Closing: Confident, clear call to action — request an interview, give contact details
6. Sign off: 'Kind regards,' followed by their full name

Length: 280 to 350 words. No longer. Tone: Professional, warm, distinctly South African — never stiff or corporate. Do NOT use: 'I am writing to express my interest', 'To whom it may concern', 'I believe I am a strong candidate'

Return ONLY the cover letter as plain text, no JSON wrapper.`
}

// ── Call Anthropic for one cover letter ──────────────────────────────────────
async function callAnthropicForCoverLetter(
  resume: GeneratedResume,
  jobRole: string,
  jobType: JobType,
  location: string,
  userName: string,
  model: string,
  apiKey: string,
): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key':         apiKey,
      'anthropic-version': '2023-06-01',
      'content-type':      'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      system:     SYSTEM_PROMPT,
      messages:   [
        {
          role:    'user',
          content: buildUserPrompt(resume, jobRole, jobType, location, userName),
        },
      ],
    }),
  })

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Anthropic API error (${response.status}): ${errText}`)
  }

  const data = await response.json()
  const rawContent: string = data.content?.[0]?.text ?? ''

  return rawContent.trim()
}

// ── Route handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    // ── Parse & validate body ─────────────────────────────────────────────
    let body: GenerateCoverLettersRequest
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
    }

    const { resumeData, jobRoles, jobType, location, userName, modelPreference } = body

    if (!Array.isArray(resumeData) || resumeData.length === 0)
      return NextResponse.json({ error: 'resumeData is required and must be an array.' }, { status: 400 })
    if (!Array.isArray(jobRoles) || jobRoles.length === 0)
      return NextResponse.json({ error: 'jobRoles must be a non-empty array.' }, { status: 400 })
    if (jobRoles.length > 10)
      return NextResponse.json({ error: 'jobRoles may contain a maximum of 10 roles.' }, { status: 400 })
    if (resumeData.length !== jobRoles.length)
      return NextResponse.json({ error: 'resumeData and jobRoles must be the same length.' }, { status: 400 })
    if (!location?.trim())
      return NextResponse.json({ error: 'location is required.' }, { status: 400 })
      
    const model = ANTHROPIC_MODELS[modelPreference] ?? ANTHROPIC_MODELS.sonnet

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Server misconfiguration: ANTHROPIC_API_KEY is not set.' },
        { status: 500 },
      )
    }

    // ── Call Anthropic for each cover letter in parallel ─────────────────
    const coverLetterPromises = jobRoles.map(async (role, index): Promise<string> => {
      try {
        const resume = resumeData[index]
        return await callAnthropicForCoverLetter(
          resume,
          role,
          jobType,
          location,
          userName,
          model,
          apiKey,
        )
      } catch (err: unknown) {
        console.error(`Cover letter generation for "${role}" failed:`, err)
        return `Failed to generate cover letter for ${role}. Please try again.`
      }
    })

    const coverLetters = await Promise.all(coverLetterPromises)

    // ── Return results ───────────────────────────────────────────
    return NextResponse.json({ coverLetters }, { status: 200 })
  } catch (err: unknown) {
    console.error('[/api/generate-cover-letters] Unhandled error:', err)
    return NextResponse.json(
      {
        error: err instanceof Error
          ? err.message
          : 'An unexpected server error occurred. Please try again.',
      },
      { status: 500 },
    )
  }
}
