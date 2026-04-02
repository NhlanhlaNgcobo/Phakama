import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type {
  GenerateResumesRequest,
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
const SYSTEM_PROMPT = `You are an expert South African CV writer with 15 years of experience. \
You specialise in writing ATS-optimised CVs that pass through applicant tracking systems and impress \
South African hiring managers. You understand the local job market deeply. \
Always write in a professional, confident tone. Use South African English spelling.`

// ── Build user prompt for a single role ──────────────────────────────────────
function buildUserPrompt(
  resumeText: string,
  jobRole: string,
  jobType: JobType,
  location: string,
): string {
  return `Take this existing CV and completely rewrite it to be perfectly tailored for the role of ${jobRole}. \
The job type is ${jobType} and the location is ${location}.

Original CV:
${resumeText}

Instructions:
1. Rewrite the professional summary to speak directly to ${jobRole} requirements
2. Reorder and rewrite experience bullets to highlight skills most relevant to ${jobRole}
3. Add relevant keywords that ATS systems for ${jobRole} scan for
4. Adjust the skills section to match ${jobRole} requirements
5. Keep all factual information accurate — do not invent qualifications or experience
6. If ${jobType} is 'remote', add a brief mention of remote work capabilities
7. Format as clean sections: Contact Info, Professional Summary, Experience, Education, Skills, Certifications

Return ONLY a JSON object with this exact structure (no markdown, no code fences, raw JSON only):
{
  "name": "string",
  "contact": {
    "phone": "string",
    "email": "string",
    "city": "string",
    "linkedin": "string"
  },
  "summary": "string",
  "experience": [
    {
      "title": "string",
      "company": "string",
      "dates": "string",
      "bullets": ["string"]
    }
  ],
  "education": [
    {
      "degree": "string",
      "institution": "string",
      "year": "string"
    }
  ],
  "skills": ["string"],
  "certifications": ["string"]
}`
}

// ── Call Anthropic for one role ──────────────────────────────────────────────
async function callAnthropicForRole(
  resumeText: string,
  jobRole: string,
  jobType: JobType,
  location: string,
  model: string,
  apiKey: string,
): Promise<GeneratedResume> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key':         apiKey,
      'anthropic-version': '2023-06-01',
      'content-type':      'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: 2048,
      system:     SYSTEM_PROMPT,
      messages:   [
        {
          role:    'user',
          content: buildUserPrompt(resumeText, jobRole, jobType, location),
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

  // Strip markdown code fences if the model wrapped the JSON anyway
  const jsonString = rawContent
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/,           '')
    .trim()

  let parsed: Omit<GeneratedResume, 'jobRole'>
  try {
    parsed = JSON.parse(jsonString)
  } catch {
    throw new Error(`Failed to parse JSON for role "${jobRole}": ${jsonString.slice(0, 200)}`)
  }

  return { ...parsed, jobRole }
}

// ── Route handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    // ── Parse & validate body ─────────────────────────────────────────────
    let body: GenerateResumesRequest
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
    }

    const { userId, resumeText, jobRoles, jobType, location, modelPreference } = body

    if (!userId)                      return NextResponse.json({ error: 'userId is required.'      }, { status: 400 })
    if (!resumeText?.trim())          return NextResponse.json({ error: 'resumeText is required.'  }, { status: 400 })
    if (!Array.isArray(jobRoles) || jobRoles.length === 0)
                                      return NextResponse.json({ error: 'jobRoles must be a non-empty array.' }, { status: 400 })
    if (jobRoles.length > 10)         return NextResponse.json({ error: 'jobRoles may contain a maximum of 10 roles.' }, { status: 400 })
    if (!location?.trim())            return NextResponse.json({ error: 'location is required.'    }, { status: 400 })

    const model = ANTHROPIC_MODELS[modelPreference] ?? ANTHROPIC_MODELS.sonnet

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Server misconfiguration: ANTHROPIC_API_KEY is not set.' },
        { status: 500 },
      )
    }

    // ── STEP 1 — Check quota ──────────────────────────────────────────────
    const supabase = createClient()

    const { data: userRow, error: userError } = await supabase
      .from('users')
      .select('generations_used, generations_limit, plan')
      .eq('id', userId)
      .single()

    if (userError || !userRow) {
      return NextResponse.json(
        { error: 'User not found. Please log in again.' },
        { status: 404 },
      )
    }

    if (userRow.generations_used >= userRow.generations_limit) {
      return NextResponse.json(
        { error: 'You have reached your plan limit. Please upgrade to continue.' },
        { status: 403 },
      )
    }

    // ── STEP 2 — Call Anthropic for each role in parallel ─────────────────
    const rolePromises = jobRoles.map(async (role): Promise<GeneratedResume> => {
      try {
        return await callAnthropicForRole(
          resumeText,
          role,
          jobType,
          location,
          model,
          apiKey,
        )
      } catch (err: unknown) {
        // Per-role failures are soft — we return partial results rather
        // than aborting the whole request.
        console.error(`Role "${role}" failed:`, err)
        return {
          jobRole:        role,
          name:           '',
          contact:        { phone: '', email: '', city: '', linkedin: '' },
          summary:        '',
          experience:     [],
          education:      [],
          skills:         [],
          certifications: [],
          error:          err instanceof Error ? err.message : 'Unknown error',
        }
      }
    })

    const resumes = await Promise.all(rolePromises)

    // ── STEP 3 — Insert generation record (status: 'processing') ──────────
    const { data: genRow, error: genInsertError } = await supabase
      .from('generations')
      .insert({
        user_id:   userId,
        job_roles: jobRoles,
        job_type:  jobType,
        location:  location.trim(),
        status:    'processing',
      })
      .select('id')
      .single()

    if (genInsertError || !genRow) {
      // Non-fatal: we still return the resumes even if DB insert fails.
      console.error('Failed to insert generation row:', genInsertError?.message)
    }

    // Increment usage counter
    const { error: updateError } = await supabase
      .from('users')
      .update({ generations_used: userRow.generations_used + 1 })
      .eq('id', userId)

    if (updateError) {
      console.error('Failed to increment generations_used:', updateError.message)
    }

    // ── STEP 4 — Return results ───────────────────────────────────────────
    return NextResponse.json(
      {
        generationId: genRow?.id ?? null,
        resumes,
      },
      { status: 200 },
    )
  } catch (err: unknown) {
    console.error('[/api/generate-resumes] Unhandled error:', err)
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
