import crypto from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'
import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import { z } from 'zod'
import { getAdminStorageBucket } from '@/lib/firebase/admin'
import type {
  GeneratedDocumentRef,
  GeneratedResume,
  GeneratedResumeDocument,
  GenerationDocumentMapItem,
  GenerationRecord,
  JobSearchMeta,
  JobType,
  ScrapedJob,
} from '@/lib/domain'
import { getResumeTemplateName, type ResumeTemplate } from '@/lib/resume-templates'
import { getGeneration, getResumeById, updateGeneration } from '@/lib/server/firestore'
import { getAppBaseUrl, isLocalDevMode } from '@/lib/server/runtime'

const ANTHROPIC_MODELS = {
  standard: 'claude-3-5-sonnet-20241022',
  premium: 'claude-3-7-sonnet-20250219',
} as const

const generatedResumeSchema = z.object({
  name: z.string().min(1).default('Candidate'),
  contact: z.object({
    phone: z.string().default(''),
    email: z.string().default(''),
    city: z.string().default(''),
    linkedin: z.string().default(''),
  }),
  summary: z.string().min(40),
  experience: z.array(
    z.object({
      title: z.string().min(1),
      company: z.string().min(1),
      dates: z.string().min(1),
      bullets: z.array(z.string().min(1)).min(1),
    })
  ).min(1),
  education: z.array(
    z.object({
      degree: z.string().min(1),
      institution: z.string().min(1),
      year: z.string().default(''),
    })
  ).default([]),
  skills: z.array(z.string().min(1)).min(3),
  certifications: z.array(z.string().min(1)).default([]),
})

type SearchRequest = {
  requestedRoles: string[]
  jobType: JobType
  location: string
}

type SearchProviderResult = {
  jobs: ScrapedJob[]
  totalFetched: number
}

type SearchProvider = {
  id: string
  enabled: boolean
  search: (request: SearchRequest) => Promise<SearchProviderResult>
}

type FallbackJobSeed = {
  applyBase: string
  platform: string
  provider: string
}

function sanitizeFilename(name: string) {
  return name.replace(/[^a-z0-9_\-\s]/gi, '_').replace(/\s+/g, ' ').trim()
}

function sanitizeText(value: string, fallback = '') {
  return value.replace(/\s+/g, ' ').trim() || fallback
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function extractJsonBlock(value: string) {
  const cleaned = value.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('AI response did not contain valid resume JSON.')
  }
  return cleaned.slice(start, end + 1)
}

function detectPlatformLabel(input: string) {
  const normalized = input.toLowerCase()
  if (normalized.includes('linkedin')) {
    return 'LinkedIn'
  }
  if (normalized.includes('indeed')) {
    return 'Indeed'
  }
  if (normalized.includes('adzuna')) {
    return 'Adzuna'
  }
  if (normalized.includes('careerjunction')) {
    return 'CareerJunction'
  }
  if (normalized.includes('pnet')) {
    return 'Pnet'
  }
  if (normalized.includes('glassdoor')) {
    return 'Glassdoor'
  }
  if (normalized.includes('google')) {
    return 'Google Jobs'
  }
  return input || 'Web'
}

function getRoleKey(role: string) {
  return slugify(role) || 'role'
}

function buildFallbackApplyLink(base: string, role: string, location: string, jobType: JobType) {
  const query = `${role} ${location} ${jobType === 'any' ? 'jobs' : `${jobType} jobs`} South Africa`
  return `${base}${encodeURIComponent(query)}`
}

function buildFallbackJobs(request: SearchRequest) {
  const seeds: FallbackJobSeed[] = [
    {
      platform: 'LinkedIn',
      provider: 'local_fallback_linkedin',
      applyBase: 'https://www.linkedin.com/jobs/search/?keywords=',
    },
    {
      platform: 'Indeed',
      provider: 'local_fallback_indeed',
      applyBase: 'https://za.indeed.com/jobs?q=',
    },
    {
      platform: 'Google Jobs',
      provider: 'local_fallback_google',
      applyBase: 'https://www.google.com/search?q=',
    },
  ]

  return request.requestedRoles.flatMap((role) => {
    const roleKey = getRoleKey(role)
    return seeds.map((seed, index) => ({
      id: crypto.randomUUID(),
      matchedRole: role,
      matchedRoleKey: roleKey,
      role_tag: role,
      job_title: `${role} opportunities`,
      company_name: seed.platform,
      location: request.location,
      job_type: request.jobType,
      salary: 'Check live listing',
      posted_date: 'Search live now',
      description_snippet:
        `Open ${seed.platform} search results for ${role} in ${request.location} and use the matched Zivuse documents to apply with confidence.`,
      apply_link: buildFallbackApplyLink(seed.applyBase, role, request.location, request.jobType),
      source: seed.platform,
      sourceProvider: seed.provider,
      sourcePlatform: seed.platform,
      relevanceScore: 24 - index,
      applyState: 'ready_to_apply' as const,
      documentRoleKey: roleKey,
    }))
  })
}

function scoreJob(job: Omit<ScrapedJob, 'id' | 'matchedRole' | 'matchedRoleKey' | 'relevanceScore' | 'applyState' | 'documentRoleKey'>, request: SearchRequest) {
  const haystack = `${job.job_title} ${job.description_snippet} ${job.company_name}`.toLowerCase()
  const roleScores = request.requestedRoles.map((role) => {
    const roleTokens = role.toLowerCase().split(/\s+/).filter(Boolean)
    return roleTokens.reduce((score, token) => score + (haystack.includes(token) ? 8 : 0), 0)
  })

  const bestRoleIndex = roleScores.indexOf(Math.max(...roleScores))
  const matchedRole = request.requestedRoles[Math.max(bestRoleIndex, 0)] || request.requestedRoles[0]
  const matchedRoleKey = getRoleKey(matchedRole)

  let relevanceScore = roleScores[Math.max(bestRoleIndex, 0)] || 0
  if (job.location.toLowerCase().includes(request.location.toLowerCase())) {
    relevanceScore += 5
  }
  if (request.jobType !== 'any' && job.job_type.toLowerCase().includes(request.jobType.toLowerCase())) {
    relevanceScore += 4
  }
  if (job.apply_link) {
    relevanceScore += 2
  }

  return {
    matchedRole,
    matchedRoleKey,
    relevanceScore,
  }
}

function buildResumeFromStructuredData(data: GeneratedResumeDocument, role: string): GeneratedResume {
  const contactParts = data.contact.split('|').map((item) => item.trim()).filter(Boolean)

  return {
    jobRole: role,
    name: sanitizeText(data.name, 'Candidate'),
    contact: {
      phone: contactParts.find((item) => /\+|\d{3}/.test(item)) || '',
      email: contactParts.find((item) => item.includes('@')) || '',
      city: contactParts.find((item) => !item.includes('@') && !/\+|\d{3}/.test(item)) || '',
      linkedin: sanitizeText(data.linkedin),
    },
    summary: sanitizeText(data.summary, `${data.name || 'Candidate'} is a strong fit for ${role}.`),
    experience: data.experience
      .filter((item) => item.title || item.company)
      .map((item) => ({
        title: sanitizeText(item.title, role),
        company: sanitizeText(item.company, 'Recent Employer'),
        dates: sanitizeText(item.dates, 'Dates available on request'),
        bullets: item.bullets.map((bullet) => sanitizeText(bullet)).filter(Boolean),
      }))
      .filter((item) => item.bullets.length > 0),
    education: data.education
      .filter((item) => item.degree || item.institution)
      .map((item) => ({
        degree: sanitizeText(item.degree, 'Qualification'),
        institution: sanitizeText(item.institution, 'Institution'),
        year: sanitizeText(item.year),
      })),
    skills: data.skills
      .flatMap((item) => item.items.split(','))
      .map((item) => sanitizeText(item))
      .filter(Boolean),
    certifications: data.certifications.map((item) => sanitizeText(item)).filter(Boolean),
  }
}

async function callAnthropic(system: string, user: string, model: string, maxTokens: number) {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured.')
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  })

  if (!response.ok) {
    throw new Error(`Anthropic request failed (${response.status})`)
  }

  const data = (await response.json()) as { content?: Array<{ text?: string }> }
  return data.content?.[0]?.text?.trim() || ''
}

async function generateResumeForRole(params: {
  rawText: string
  structuredData: GeneratedResumeDocument | null
  role: string
  jobType: JobType
  location: string
  modelTier: 'standard' | 'premium'
}) {
  const structuredFallback = params.structuredData
    ? buildResumeFromStructuredData(params.structuredData, params.role)
    : null

  try {
    const systemPrompt =
      'You are an expert South African CV writer. Return JSON only. Keep facts accurate, ATS-friendly, and grounded in the supplied source material.'
    const userPrompt = `Rewrite this base CV for the role "${params.role}" in ${params.location} for a ${params.jobType} job.

Return JSON only using this schema:
{
  "name": "string",
  "contact": { "phone": "string", "email": "string", "city": "string", "linkedin": "string" },
  "summary": "string",
  "experience": [{ "title": "string", "company": "string", "dates": "string", "bullets": ["string"] }],
  "education": [{ "degree": "string", "institution": "string", "year": "string" }],
  "skills": ["string"],
  "certifications": ["string"]
}

Base CV:
${params.rawText}`

    const output = await callAnthropic(
      systemPrompt,
      userPrompt,
      ANTHROPIC_MODELS[params.modelTier],
      1800
    )

    const parsed = generatedResumeSchema.parse(JSON.parse(extractJsonBlock(output)))
    return {
      ...parsed,
      jobRole: params.role,
    } satisfies GeneratedResume
  } catch (error) {
    if (structuredFallback) {
      return structuredFallback
    }
    throw error
  }
}

function buildFallbackCoverLetter(params: {
  candidateName: string
  role: string
  location: string
  summary: string
  skills: string[]
}) {
  return [
    'Dear Hiring Manager,',
    '',
    `I am excited to apply for the ${params.role} opportunity in ${params.location}. ${params.summary}`,
    '',
    `My background includes strengths in ${params.skills.slice(0, 5).join(', ')}, and I would bring a practical, steady approach to the role from day one.`,
    '',
    'I would value the chance to discuss how my experience can support your team. Thank you for your time and consideration.',
    '',
    'Kind regards,',
    params.candidateName,
  ].join('\n')
}

async function generateCoverLetter(params: {
  resume: GeneratedResume
  role: string
  jobType: JobType
  location: string
  modelTier: 'standard' | 'premium'
}) {
  try {
    const systemPrompt =
      'You write strong, direct South African cover letters. Return plain text only. Keep the tone warm, human, and professional.'
    const experienceSummary = params.resume.experience
      .map((item) => `${item.title} at ${item.company} (${item.dates})`)
      .join('\n')
    const userPrompt = `Write a tailored cover letter for ${params.role} in ${params.location} for a ${params.jobType} role.

Candidate summary:
${params.resume.summary}

Skills:
${params.resume.skills.join(', ')}

Experience:
${experienceSummary}

Keep it between 230 and 320 words.`

    return await callAnthropic(
      systemPrompt,
      userPrompt,
      ANTHROPIC_MODELS[params.modelTier],
      900
    )
  } catch {
    return buildFallbackCoverLetter({
      candidateName: params.resume.name || 'Candidate',
      role: params.role,
      location: params.location,
      summary: params.resume.summary,
      skills: params.resume.skills,
    })
  }
}

async function searchGoogleJobsProvider(request: SearchRequest): Promise<SearchProviderResult> {
  const apiKey = process.env.SERPAPI_KEY
  if (!apiKey) {
    return { jobs: [], totalFetched: 0 }
  }

  const jobs = await Promise.all(
    request.requestedRoles.map(async (role) => {
      const query = `${role} ${request.jobType === 'any' ? '' : request.jobType} jobs ${request.location} South Africa`
      const params = new URLSearchParams({
        engine: 'google_jobs',
        q: query,
        location: 'South Africa',
        api_key: apiKey,
        num: '8',
      })
      const response = await fetch(`https://serpapi.com/search?${params.toString()}`)
      if (!response.ok) {
        throw new Error(`SerpApi Google Jobs failed (${response.status})`)
      }

      const data = (await response.json()) as { jobs_results?: Array<Record<string, unknown>> }
      const rawJobs = data.jobs_results || []

      return rawJobs.map((job) => {
        const via = typeof job.via === 'string' ? job.via : 'Google Jobs'
        const score = scoreJob(
          {
            role_tag: role,
            job_title: typeof job.title === 'string' ? job.title : 'Untitled role',
            company_name: typeof job.company_name === 'string' ? job.company_name : 'Unknown company',
            location: typeof job.location === 'string' ? job.location : request.location,
            job_type: request.jobType,
            salary: typeof job.detected_extensions === 'object' && job.detected_extensions && 'salary' in job.detected_extensions
              ? String((job.detected_extensions as { salary?: string }).salary || 'Not specified')
              : 'Not specified',
            posted_date: typeof job.detected_extensions === 'object' && job.detected_extensions && 'posted_at' in job.detected_extensions
              ? String((job.detected_extensions as { posted_at?: string }).posted_at || 'Recently')
              : 'Recently',
            description_snippet: typeof job.description === 'string' ? job.description.slice(0, 180) : '',
            apply_link: typeof job.share_link === 'string' ? job.share_link : '',
            source: via,
            sourceProvider: 'serpapi_google_jobs',
            sourcePlatform: detectPlatformLabel(via),
          },
          request
        )

        return {
          id: '',
          matchedRole: score.matchedRole,
          matchedRoleKey: score.matchedRoleKey,
          role_tag: role,
          job_title: typeof job.title === 'string' ? job.title : 'Untitled role',
          company_name: typeof job.company_name === 'string' ? job.company_name : 'Unknown company',
          location: typeof job.location === 'string' ? job.location : request.location,
          job_type: request.jobType,
          salary: typeof job.detected_extensions === 'object' && job.detected_extensions && 'salary' in job.detected_extensions
            ? String((job.detected_extensions as { salary?: string }).salary || 'Not specified')
            : 'Not specified',
          posted_date: typeof job.detected_extensions === 'object' && job.detected_extensions && 'posted_at' in job.detected_extensions
            ? String((job.detected_extensions as { posted_at?: string }).posted_at || 'Recently')
            : 'Recently',
          description_snippet: typeof job.description === 'string' ? job.description.slice(0, 180) : '',
          apply_link: typeof job.share_link === 'string' ? job.share_link : '',
          source: via,
          sourceProvider: 'serpapi_google_jobs',
          sourcePlatform: detectPlatformLabel(via),
          relevanceScore: score.relevanceScore,
          applyState: 'ready_to_apply',
          documentRoleKey: score.matchedRoleKey,
        } satisfies ScrapedJob
      })
    })
  )

  const flattened = jobs.flat()
  return { jobs: flattened, totalFetched: flattened.length }
}

async function searchAdzunaProvider(request: SearchRequest): Promise<SearchProviderResult> {
  const appId = process.env.ADZUNA_APP_ID
  const appKey = process.env.ADZUNA_APP_KEY

  if (!appId || !appKey) {
    return { jobs: [], totalFetched: 0 }
  }

  const jobs = await Promise.all(
    request.requestedRoles.map(async (role) => {
      const params = new URLSearchParams({
        app_id: appId,
        app_key: appKey,
        what: role,
        where: request.location,
        results_per_page: '10',
        content_type: 'application/json',
      })

      const response = await fetch(`https://api.adzuna.com/v1/api/jobs/za/search/1?${params.toString()}`)
      if (!response.ok) {
        throw new Error(`Adzuna search failed (${response.status})`)
      }

      const data = (await response.json()) as {
        results?: Array<{
          title?: string
          company?: { display_name?: string }
          location?: { display_name?: string }
          redirect_url?: string
          description?: string
          contract_time?: string
          salary_is_predicted?: string
          created?: string
          category?: { label?: string }
        }>
      }

      const rawJobs = data.results || []

      return rawJobs.map((job) => {
        const score = scoreJob(
          {
            role_tag: role,
            job_title: job.title || 'Untitled role',
            company_name: job.company?.display_name || 'Unknown company',
            location: job.location?.display_name || request.location,
            job_type: job.contract_time || request.jobType,
            salary: job.salary_is_predicted || 'Not specified',
            posted_date: job.created || 'Recently',
            description_snippet: job.description?.slice(0, 180) || '',
            apply_link: job.redirect_url || '',
            source: 'Adzuna',
            sourceProvider: 'adzuna',
            sourcePlatform: detectPlatformLabel(job.category?.label || 'Adzuna'),
          },
          request
        )

        return {
          id: '',
          matchedRole: score.matchedRole,
          matchedRoleKey: score.matchedRoleKey,
          role_tag: role,
          job_title: job.title || 'Untitled role',
          company_name: job.company?.display_name || 'Unknown company',
          location: job.location?.display_name || request.location,
          job_type: job.contract_time || request.jobType,
          salary: job.salary_is_predicted || 'Not specified',
          posted_date: job.created || 'Recently',
          description_snippet: job.description?.slice(0, 180) || '',
          apply_link: job.redirect_url || '',
          source: 'Adzuna',
          sourceProvider: 'adzuna',
          sourcePlatform: detectPlatformLabel(job.category?.label || 'Adzuna'),
          relevanceScore: score.relevanceScore,
          applyState: 'ready_to_apply',
          documentRoleKey: score.matchedRoleKey,
        } satisfies ScrapedJob
      })
    })
  )

  const flattened = jobs.flat()
  return { jobs: flattened, totalFetched: flattened.length }
}

function buildSearchProviders(): SearchProvider[] {
  return [
    {
      id: 'serpapi_google_jobs',
      enabled: Boolean(process.env.SERPAPI_KEY),
      search: searchGoogleJobsProvider,
    },
    {
      id: 'adzuna',
      enabled: Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
      search: searchAdzunaProvider,
    },
  ]
}

function dedupeAndRankJobs(jobs: ScrapedJob[]) {
  const seen = new Map<string, ScrapedJob>()

  for (const job of jobs) {
    const dedupeKey = [
      sanitizeText(job.job_title).toLowerCase(),
      sanitizeText(job.company_name).toLowerCase(),
      sanitizeText(job.location).toLowerCase(),
      sanitizeText(job.apply_link).toLowerCase(),
    ].join('|')

    const existing = seen.get(dedupeKey)
    if (!existing || existing.relevanceScore < job.relevanceScore) {
      seen.set(
        dedupeKey,
        {
          ...job,
          id: crypto.randomUUID(),
        }
      )
    }
  }

  return Array.from(seen.values()).sort((left, right) => right.relevanceScore - left.relevanceScore)
}

async function searchJobsAcrossProviders(request: SearchRequest) {
  const providers = buildSearchProviders().filter((provider) => provider.enabled)

  if (!providers.length) {
    const fallbackJobs = buildFallbackJobs(request)
    return {
      jobs: fallbackJobs,
      meta: {
        providersAttempted: ['local_fallback'],
        providersSucceeded: ['local_fallback'],
        providerFailures: [],
        totalFetched: fallbackJobs.length,
        dedupedCount: fallbackJobs.length,
      } satisfies JobSearchMeta,
    }
  }

  const providersAttempted = providers.map((provider) => provider.id)
  const providersSucceeded: string[] = []
  const providerFailures: JobSearchMeta['providerFailures'] = []
  const collected: ScrapedJob[] = []
  let totalFetched = 0

  for (const provider of providers) {
    try {
      const result = await provider.search(request)
      providersSucceeded.push(provider.id)
      totalFetched += result.totalFetched
      collected.push(...result.jobs)
    } catch (error) {
      providerFailures.push({
        provider: provider.id,
        reason: error instanceof Error ? error.message : 'Unknown provider error',
      })
    }
  }

  const deduped = dedupeAndRankJobs(collected).slice(0, 40)
  const fallbackJobs = !deduped.length ? buildFallbackJobs(request) : []

  return {
    jobs: deduped.length ? deduped : fallbackJobs,
    meta: {
      providersAttempted,
      providersSucceeded: deduped.length ? providersSucceeded : [...providersSucceeded, 'local_fallback'],
      providerFailures,
      totalFetched,
      dedupedCount: deduped.length || fallbackJobs.length,
    } satisfies JobSearchMeta,
  }
}

function buildContactLine(resume: GeneratedResume) {
  return [resume.contact.email, resume.contact.phone, resume.contact.city, resume.contact.linkedin].filter(Boolean).join(' | ')
}

function addSection(children: Paragraph[], heading: string, body: Array<Paragraph>) {
  children.push(new Paragraph({ text: heading, heading: HeadingLevel.HEADING_2 }))
  children.push(...body)
}

async function createResumeDocx(resume: GeneratedResume, templateId: ResumeTemplate) {
  const children: Paragraph[] = []
  const contactLine = buildContactLine(resume)

  if (templateId === 'executive') {
    children.push(
      new Paragraph({
        text: resume.name || 'Professional Resume',
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.LEFT,
      }),
      new Paragraph({
        text: `${resume.jobRole} | ${contactLine}`.trim(),
        spacing: { after: 220 },
      })
    )
  } else {
    children.push(
      new Paragraph({
        text: resume.name || 'Professional Resume',
        heading: HeadingLevel.HEADING_1,
        alignment: templateId === 'compact' ? AlignmentType.LEFT : AlignmentType.CENTER,
      }),
      new Paragraph({
        alignment: templateId === 'compact' ? AlignmentType.LEFT : AlignmentType.CENTER,
        children: [new TextRun({ text: contactLine })],
        spacing: { after: 220 },
      })
    )
  }

  addSection(children, 'Professional Summary', [new Paragraph({ text: resume.summary })])

  const experienceBody: Paragraph[] = []
  for (const experience of resume.experience) {
    experienceBody.push(
      new Paragraph({
        children: [
          new TextRun({ text: experience.title, bold: true }),
          new TextRun({ text: ` | ${experience.company} | ${experience.dates}` }),
        ],
      })
    )
    for (const bullet of experience.bullets) {
      experienceBody.push(new Paragraph({ text: bullet, bullet: { level: 0 } }))
    }
  }
  addSection(children, 'Experience', experienceBody)

  if (resume.education.length) {
    addSection(
      children,
      'Education',
      resume.education.map((education) =>
        new Paragraph({
          text: `${education.degree} | ${education.institution} | ${education.year}`.replace(/\s+\|\s*$/, ''),
        })
      )
    )
  }

  addSection(
    children,
    templateId === 'compact' ? 'Core Skills' : 'Skills',
    [new Paragraph({ text: templateId === 'compact' ? resume.skills.join(' | ') : resume.skills.join(', ') })]
  )

  if (resume.certifications.length) {
    addSection(
      children,
      'Certifications',
      resume.certifications.map((certification) => new Paragraph({ text: certification, bullet: { level: 0 } }))
    )
  }

  children.push(
    new Paragraph({
      text: `Template: ${getResumeTemplateName(templateId)}`,
      spacing: { before: 220 },
    })
  )

  const doc = new Document({
    sections: [{ children }],
  })

  return Packer.toBuffer(doc)
}

async function createCoverLetterDocx(text: string, role: string, name: string) {
  const lines = text
    .split('\n')
    .map((line) => line.trimEnd())
    .filter((line, index, values) => line || values[index - 1] !== '')
    .map((line) => new Paragraph({ text: line || ' ' }))

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ text: name, heading: HeadingLevel.HEADING_1 }),
          new Paragraph({ text: `Application for ${role}` }),
          ...lines,
        ],
      },
    ],
  })
  return Packer.toBuffer(doc)
}

async function createJobsWorkbook(jobs: ScrapedJob[]) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Matched Jobs')
  sheet.columns = [
    { header: 'Matched Role', key: 'matchedRole', width: 24 },
    { header: 'Platform', key: 'sourcePlatform', width: 18 },
    { header: 'Job Title', key: 'job_title', width: 28 },
    { header: 'Company', key: 'company_name', width: 24 },
    { header: 'Location', key: 'location', width: 20 },
    { header: 'Apply Link', key: 'apply_link', width: 42 },
    { header: 'Relevance', key: 'relevanceScore', width: 12 },
  ]
  jobs.forEach((job) => sheet.addRow(job))
  return workbook.xlsx.writeBuffer()
}

async function uploadDocument(buffer: Buffer, generationId: string, folder: string, fileName: string, contentType: string) {
  const filePath = `generations/${generationId}/${folder}/${fileName}`

  if (isLocalDevMode()) {
    const relativePath = path.join('generated', generationId, folder, fileName)
    const absolutePath = path.join(process.cwd(), 'public', relativePath)
    await mkdir(path.dirname(absolutePath), { recursive: true })
    await writeFile(absolutePath, buffer)

    return {
      fileName,
      storagePath: filePath,
      downloadUrl: `${getAppBaseUrl()}/${relativePath.replace(/\\/g, '/')}`,
    } satisfies GeneratedDocumentRef
  }

  const file = getAdminStorageBucket().file(filePath)
  await file.save(buffer, {
    resumable: false,
    contentType,
    metadata: {
      cacheControl: 'private, max-age=300',
    },
  })
  const [downloadUrl] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
  })

  return {
    fileName,
    storagePath: filePath,
    downloadUrl,
  } satisfies GeneratedDocumentRef
}

async function uploadZip(buffer: Buffer, generationId: string) {
  const filePath = `generations/${generationId}/application-pack-${crypto.randomUUID()}.zip`

  if (isLocalDevMode()) {
    const fileName = path.basename(filePath)
    const relativePath = path.join('generated', generationId, fileName)
    const absolutePath = path.join(process.cwd(), 'public', relativePath)
    await mkdir(path.dirname(absolutePath), { recursive: true })
    await writeFile(absolutePath, buffer)
    return {
      path: filePath,
      url: `${getAppBaseUrl()}/${relativePath.replace(/\\/g, '/')}`,
    }
  }

  const file = getAdminStorageBucket().file(filePath)
  await file.save(buffer, {
    resumable: false,
    contentType: 'application/zip',
    metadata: {
      cacheControl: 'private, max-age=300',
    },
  })
  const [url] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
  })
  return { path: filePath, url }
}

function countByPlatform(jobs: ScrapedJob[]) {
  return jobs.reduce<Record<string, number>>((acc, job) => {
    acc[job.sourcePlatform] = (acc[job.sourcePlatform] || 0) + 1
    return acc
  }, {})
}

function getHumanProgressLabel(generation: GenerationRecord, step: 'reading' | 'resume' | 'letter' | 'jobs' | 'packaging' | 'ready', role?: string) {
  switch (step) {
    case 'reading':
      return 'We are reviewing your base CV and getting the workspace ready.'
    case 'resume':
      return `We are tailoring a resume for ${role || 'this role'}.`
    case 'letter':
      return `We are drafting a cover letter for ${role || 'this role'}.`
    case 'jobs':
      return 'We are collecting matched job posts from available platforms.'
    case 'packaging':
      return 'We are packaging your matched documents and application links.'
    case 'ready':
      return 'Your application workspace is ready to review.'
    default:
      return generation.progressLabel
  }
}

export async function processGenerationJob(generationId: string) {
  const generation = await getGeneration(generationId)
  if (!generation) {
    return
  }

  const resume = await getResumeById(generation.resumeId)
  if (!resume) {
    await updateGeneration(generationId, {
      status: 'failed',
      error: 'No base CV found. Upload or build a CV first.',
      progressLabel: 'We could not find a saved base CV for this request.',
      progressPct: 100,
    })
    return
  }

  try {
    await updateGeneration(generationId, {
      status: 'processing',
      progressPct: 10,
      progressLabel: getHumanProgressLabel(generation, 'reading'),
    })

    const resumes: GeneratedResume[] = []
    const coverLetters: string[] = []
    const failures: string[] = []
    const documentMap: GenerationDocumentMapItem[] = []

    for (let index = 0; index < generation.requestedRoles.length; index += 1) {
      const role = generation.requestedRoles[index]
      const roleKey = getRoleKey(role)
      const resumeProgressBase = 20 + Math.round((index / generation.requestedRoles.length) * 24)

      try {
        await updateGeneration(generationId, {
          progressPct: resumeProgressBase,
          progressLabel: getHumanProgressLabel(generation, 'resume', role),
        })

        const tailoredResume = await generateResumeForRole({
          rawText: resume.rawText,
          structuredData: resume.structuredData,
          role,
          jobType: generation.jobType,
          location: generation.location,
          modelTier: generation.modelTier,
        })

        resumes.push(tailoredResume)

        await updateGeneration(generationId, {
          progressPct: 46 + Math.round((index / generation.requestedRoles.length) * 18),
          progressLabel: getHumanProgressLabel(generation, 'letter', role),
        })

        const coverLetter = await generateCoverLetter({
          resume: tailoredResume,
          role,
          jobType: generation.jobType,
          location: generation.location,
          modelTier: generation.modelTier,
        })
        coverLetters.push(coverLetter)

        const resumeFileName = `resume-${sanitizeFilename(role)}.docx`
        const coverLetterFileName = `cover-letter-${sanitizeFilename(role)}.docx`
        const resumeBuffer = await createResumeDocx(tailoredResume, generation.templateId)
        const coverLetterBuffer = await createCoverLetterDocx(
          coverLetter,
          role,
          tailoredResume.name || 'Applicant'
        )

        const [resumeRef, coverLetterRef] = await Promise.all([
          uploadDocument(
            resumeBuffer,
            generationId,
            'resumes',
            resumeFileName,
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          ),
          uploadDocument(
            coverLetterBuffer,
            generationId,
            'cover-letters',
            coverLetterFileName,
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          ),
        ])

        documentMap.push({
          roleKey,
          roleLabel: role,
          templateId: generation.templateId,
          resume: resumeRef,
          coverLetter: coverLetterRef,
        })
      } catch (error) {
        failures.push(`${role}: ${error instanceof Error ? error.message : 'Unknown generation error'}`)
      }
    }

    if (!resumes.length) {
      throw new Error(failures[0] || 'No resumes could be generated for this request.')
    }

    await updateGeneration(generationId, {
      progressPct: 70,
      progressLabel: getHumanProgressLabel(generation, 'jobs'),
      documentMap,
      error: failures.length ? `Partial generation issues: ${failures.join(' | ')}` : null,
    })

    const jobResults = await searchJobsAcrossProviders({
      requestedRoles: generation.requestedRoles,
      jobType: generation.jobType,
      location: generation.location,
    })

    const matchedJobs = jobResults.jobs.map((job) => {
      const matchingDocument = documentMap.find((item) => item.roleKey === job.documentRoleKey)
      return {
        ...job,
        applyState: matchingDocument ? 'ready_to_apply' : 'not_started',
      } satisfies ScrapedJob
    })

    await updateGeneration(generationId, {
      progressPct: 86,
      progressLabel: getHumanProgressLabel(generation, 'packaging'),
      jobs: matchedJobs,
      jobSearchMeta: jobResults.meta,
    })

    const zip = new JSZip()
    const root = zip.folder('zivuse-application-pack')
    const resumesFolder = root?.folder('resumes')
    const lettersFolder = root?.folder('cover-letters')
    if (!root || !resumesFolder || !lettersFolder) {
      throw new Error('Failed to create ZIP structure.')
    }

    for (const document of documentMap) {
      const roleResume = resumes.find((item) => getRoleKey(item.jobRole) === document.roleKey)
      const roleCoverLetter = coverLetters[resumes.findIndex((item) => getRoleKey(item.jobRole) === document.roleKey)]
      if (!roleResume || !roleCoverLetter) {
        continue
      }

      resumesFolder.file(
        document.resume.fileName,
        await createResumeDocx(roleResume, generation.templateId)
      )
      lettersFolder.file(
        document.coverLetter.fileName,
        await createCoverLetterDocx(roleCoverLetter, roleResume.jobRole, roleResume.name || 'Applicant')
      )
    }

    if (matchedJobs.length) {
      const workbook = await createJobsWorkbook(matchedJobs)
      root.file('job-matches.xlsx', Buffer.from(workbook))
    }

    const platformCounts = countByPlatform(matchedJobs)

    root.file(
      'README.txt',
      [
        'This application workspace was generated by Zivuse.',
        `Resume template: ${getResumeTemplateName(generation.templateId)}.`,
        `Matched jobs: ${matchedJobs.length}.`,
        `Platforms: ${Object.entries(platformCounts).map(([platform, count]) => `${platform} (${count})`).join(', ') || 'No job platforms returned results'}.`,
        failures.length ? `Partial generation issues: ${failures.join(' | ')}` : 'All requested roles processed successfully.',
        'Review each resume and cover letter, then use the apply links from the web app or workbook to continue on the destination platform.',
      ].join('\n')
    )

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' })
    const upload = await uploadZip(zipBuffer, generationId)

    await updateGeneration(generationId, {
      status: 'complete',
      progressPct: 100,
      progressLabel: failures.length
        ? 'Your application workspace is ready with partial role coverage.'
        : getHumanProgressLabel(generation, 'ready'),
      fileRefs: {
        zipPath: upload.path,
        zipDownloadUrl: upload.url,
      },
      documentMap,
      jobs: matchedJobs,
      jobSearchMeta: jobResults.meta,
      stats: {
        resumeCount: documentMap.length,
        coverLetterCount: documentMap.length,
        jobCount: matchedJobs.length,
      },
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
      error: failures.length ? `Partial generation issues: ${failures.join(' | ')}` : null,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Generation failed.'
    await updateGeneration(generationId, {
      status: 'failed',
      progressPct: 100,
      progressLabel: 'We could not finish building your application workspace.',
      error: message,
    })
  }
}
