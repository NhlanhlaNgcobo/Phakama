import { NextRequest, NextResponse } from 'next/server'
import type { ScrapedJob, ScrapeJobsRequest } from '@/lib/supabase/types'

// ── Call SerpAPI for a single job role ──────────────────────────────────────────
async function fetchJobsForRole(
  role: string,
  jobType: string,
  locationPref: string,
  apiKey: string
): Promise<ScrapedJob[]> {
  const queryType = jobType === 'any' ? '' : jobType
  const qStr = `${role} ${queryType} jobs ${locationPref} South Africa`.trim().replace(/\s+/g, ' ')

  const params = new URLSearchParams({
    engine: 'google_jobs',
    q: qStr,
    location: 'South Africa',
    api_key: apiKey,
    num: '10' // Max 10 per role
  })

  // We are using SerpAPI's REST endpoint via node fetch
  const url = `https://serpapi.com/search?${params.toString()}`

  try {
    const response = await fetch(url, { method: 'GET' })

    if (!response.ok) {
      console.error(`SerpAPI error for role "${role}": HTTP ${response.status}`)
      return []
    }

    const data = await response.json()
    const jobsData: any[] = data.jobs_results || []

    return jobsData.slice(0, 10).map((job: any): ScrapedJob => {
      // Find a valid apply link. Sometimes it's inside `apply_options`.
      let applyLink = ''
      if (job.apply_options && job.apply_options.length > 0) {
        applyLink = job.apply_options[0].link
      } else if (job.share_link) {
        applyLink = job.share_link
      }

      // Truncate description to 200 chars max
      let descSnippet = job.description || ''
      if (descSnippet.length > 200) {
        descSnippet = descSnippet.substring(0, 197) + '...'
      }

      // Determine 'source' (e.g. LinkedIn, PNet, etc)
      let source = 'Unknown'
      if (job.via) {
        source = job.via.replace(/^via\s+/i, '').trim()
      }

      // Sometimes extensions array has schedule type and salary.
      let retrievedJobType = jobType !== 'any' ? jobType : 'Full-time'
      let retrievedSalary = 'Not specified'
      let postedDate = 'Recently'

      if (Array.isArray(job.detected_extensions)) {
        if (job.detected_extensions.schedule_type) {
          retrievedJobType = job.detected_extensions.schedule_type
        }
        if (job.detected_extensions.posted_at) {
          postedDate = job.detected_extensions.posted_at
        }
        if (job.detected_extensions.salary) {
          retrievedSalary = job.detected_extensions.salary
        }
      }

      return {
        role_tag: role,
        job_title: job.title || 'Untitled Role',
        company_name: job.company_name || 'Unknown Company',
        location: job.location || locationPref || 'South Africa',
        job_type: retrievedJobType,
        salary: retrievedSalary,
        posted_date: postedDate,
        description_snippet: descSnippet,
        apply_link: applyLink,
        source: source
      }
    })
  } catch (error) {
    console.error(`Fetch exception for role "${role}":`, error)
    return []
  }
}

// ── Route handler ────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    let body: ScrapeJobsRequest
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
    }

    const { jobRoles, jobType, location } = body

    if (!Array.isArray(jobRoles) || jobRoles.length === 0) {
      return NextResponse.json({ error: 'jobRoles must be a non-empty array.' }, { status: 400 })
    }
    if (jobRoles.length > 10) {
      return NextResponse.json({ error: 'jobRoles may contain a maximum of 10 roles.' }, { status: 400 })
    }
    if (!location?.trim()) {
      return NextResponse.json({ error: 'location is required.' }, { status: 400 })
    }

    const apiKey = process.env.SERPAPI_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Server misconfiguration: SERPAPI_KEY is not set.' },
        { status: 500 }
      )
    }

    // Call SerpAPI for each requested role in parallel
    const searchPromises = jobRoles.map(role => fetchJobsForRole(role, jobType, location, apiKey))
    const resultsNested = await Promise.all(searchPromises)

    // Flatten the array of arrays into a single array
    const flatJobs = resultsNested.flat()

    // Ensure we cap the total jobs to absolutely not crash UI (10 roles * 10 max per role = 100 max)
    const cappedJobs = flatJobs.slice(0, 100)

    return NextResponse.json({ jobs: cappedJobs }, { status: 200 })
  } catch (err: unknown) {
    console.error('[/api/scrape-jobs] Unhandled error:', err)
    return NextResponse.json(
      {
        error: err instanceof Error
          ? err.message
          : 'An unexpected server error occurred. Please try again.',
      },
      { status: 500 }
    )
  }
}
