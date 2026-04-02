import { NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { JobType, ModelPreference, ScrapedJob } from '@/lib/supabase/types'

// ── Types ────────────────────────────────────────────────────────────────────
interface OrchestrateBody {
  userId: string
  resumeText: string
  jobRoles: string[]
  jobType: JobType
  location: string
  modelPreference: ModelPreference
  userName?: string
}

// ── Helper to send SSE events ────────────────────────────────────────────────
function sendEvent(controller: ReadableStreamDefaultController, eventName: string, data: any) {
  const enc = new TextEncoder()
  const msg = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`
  controller.enqueue(enc.encode(msg))
}

export async function POST(req: NextRequest) {
  let body: OrchestrateBody
  try {
    body = await req.json()
  } catch {
    return new Response('Invalid body', { status: 400 })
  }

  const { userId, resumeText, jobRoles, jobType, location, modelPreference, userName } = body

  // Establish SSE stream
  const customReadable = new ReadableStream({
    async start(controller) {
      try {
        const baseUrl = req.nextUrl.origin

        // Step 1: Uploading Profile
        sendEvent(controller, 'progress', { step: 'Uploading your profile...', pct: 5 })
        
        // Ensure user hasn't hit quota
        const supabase = createClient()
        const { data: userRow } = await supabase
          .from('users')
          .select('generations_used, generations_limit')
          .eq('id', userId)
          .single()

        if (userRow && userRow.generations_used >= userRow.generations_limit) {
          throw new Error('You have reached your plan limit.')
        }

        // Create generation record
        const { data: genRow } = await supabase
          .from('generations')
          .insert({
            user_id: userId,
            job_roles: jobRoles,
            job_type: jobType,
            location: location,
            status: 'processing',
          })
          .select('id')
          .single()

        const generationId = genRow?.id || 'temp-id'

        // Step 2: Reading CV
        sendEvent(controller, 'progress', { step: 'Reading your CV...', pct: 15 })

        // ── Generate Resumes ─────────────────────────────────────────
        let pct = 25
        const resumeResults = []
        for (let i = 0; i < jobRoles.length; i++) {
          const role = jobRoles[i]
          sendEvent(controller, 'progress', { 
            step: `Tailoring Resume ${i + 1} of ${jobRoles.length}: ${role}...`, 
            pct 
          })

          const res = await fetch(`${baseUrl}/api/generate-resumes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId,
              resumeText,
              jobRoles: [role],
              jobType,
              location,
              modelPreference
            })
          })
          
          if (!res.ok) throw new Error(`Failed generating resume for ${role}`)
          
          const data = await res.json()
          resumeResults.push(data.resumes[0])
          pct += Math.floor(30 / jobRoles.length) // up to 55%
        }

        // ── Generate Cover Letters ──────────────────────────────────
        pct = 55
        const coverLetterResults = []
        for (let i = 0; i < jobRoles.length; i++) {
          const role = jobRoles[i]
          sendEvent(controller, 'progress', { 
            step: `Writing Cover Letter ${i + 1} of ${jobRoles.length}: ${role}...`, 
            pct 
          })

          const clRes = await fetch(`${baseUrl}/api/generate-cover-letters`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              resumeData: [resumeResults[i]], // specific resume for the specific role
              jobRoles: [role],
              jobType,
              location,
              userName,
              modelPreference
            })
          })
          
          if (!clRes.ok) throw new Error(`Failed generating cover letter for ${role}`)
          
          const clData = await clRes.json()
          coverLetterResults.push(clData.coverLetters[0])
          pct += Math.floor(20 / jobRoles.length) // up to 75%
        }

        // ── Scrape Jobs ─────────────────────────────────────────────
        sendEvent(controller, 'progress', { step: 'Searching for open vacancies in South Africa...', pct: 75 })
        const scrapeRes = await fetch(`${baseUrl}/api/scrape-jobs`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobRoles, jobType, location })
        })
        let jobs: ScrapedJob[] = []
        if (scrapeRes.ok) {
          const scrapeData = await scrapeRes.json()
          jobs = scrapeData.jobs || []
        }

        // ── Package Files ───────────────────────────────────────────
        sendEvent(controller, 'progress', { step: 'Building your Excel spreadsheet...', pct: 85 })
        sendEvent(controller, 'progress', { step: 'Packaging all files into ZIP...', pct: 92 })

        const packageRes = await fetch(`${baseUrl}/api/package-files`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumes: resumeResults,
            coverLetters: coverLetterResults,
            jobs,
            jobRoles,
            generationId,
            userName
          })
        })

        if (!packageRes.ok) throw new Error('Packaging failed')
        
        const pkgData = await packageRes.json()
        const zipUrl = pkgData.url

        sendEvent(controller, 'progress', { step: 'Done! Your applications are ready.', pct: 100 })
        
        sendEvent(controller, 'complete', { 
          zipUrl,
          resumeCount: resumeResults.length,
          coverLetterCount: coverLetterResults.length,
          jobCount: jobs.length
        })

        controller.close()
      } catch (err: any) {
        console.error('Orchestration error:', err)
        sendEvent(controller, 'error', { message: err.message })
        controller.close()
      }
    }
  })

  return new Response(customReadable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
