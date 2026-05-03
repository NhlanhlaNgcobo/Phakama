import type { ResumeTemplate } from '@/lib/resume-templates'

export const PLAN_LIMITS = {
  free: 1,
  starter: 5,
  pro: 25,
} as const

export type Plan = keyof typeof PLAN_LIMITS

export const JOB_TYPES = ['remote', 'hybrid', 'permanent', 'contract', 'part-time', 'any'] as const
export type JobType = (typeof JOB_TYPES)[number]

export const MODEL_TIERS = ['standard', 'premium'] as const
export type ModelTier = (typeof MODEL_TIERS)[number]

export const GENERATION_STATUSES = ['queued', 'processing', 'complete', 'failed', 'expired'] as const
export type GenerationStatus = (typeof GENERATION_STATUSES)[number]

export interface UserProfile {
  id: string
  email: string
  fullName: string
  plan: Plan
  generationsUsed: number
  generationsLimit: number
  locationPreference: string | null
  billingStatus: 'inactive' | 'active' | 'cancelled'
  createdAt: string
  updatedAt: string
}

export interface ResumeRecord {
  id: string
  userId: string
  sourceType: 'upload' | 'builder'
  templateId: ResumeTemplate
  rawText: string
  structuredData: GeneratedResumeDocument | null
  createdAt: string
  updatedAt: string
}

export interface GenerationFileRefs {
  zipPath: string
  zipDownloadUrl: string
}

export type ApplyState = 'not_started' | 'ready_to_apply' | 'applied'

export interface GeneratedDocumentRef {
  fileName: string
  storagePath: string
  downloadUrl: string
}

export interface GenerationDocumentMapItem {
  roleKey: string
  roleLabel: string
  templateId: ResumeTemplate
  resume: GeneratedDocumentRef
  coverLetter: GeneratedDocumentRef
}

export interface JobSearchMeta {
  providersAttempted: string[]
  providersSucceeded: string[]
  providerFailures: Array<{
    provider: string
    reason: string
  }>
  totalFetched: number
  dedupedCount: number
}

export interface GenerationRecord {
  id: string
  userId: string
  resumeId: string
  templateId: ResumeTemplate
  requestedRoles: string[]
  jobType: JobType
  location: string
  modelTier: ModelTier
  status: GenerationStatus
  progressPct: number
  progressLabel: string
  fileRefs: GenerationFileRefs | null
  documentMap: GenerationDocumentMapItem[]
  jobs: ScrapedJob[]
  jobSearchMeta: JobSearchMeta | null
  stats: {
    resumeCount: number
    coverLetterCount: number
    jobCount: number
  } | null
  error: string | null
  createdAt: string
  updatedAt: string
  expiresAt: string | null
}

export interface PaymentRecord {
  id: string
  userId: string
  provider: 'payfast'
  plan: Plan
  status: 'pending' | 'complete' | 'cancelled' | 'failed'
  amount: number
  billingPeriodStart: string | null
  billingPeriodEnd: string | null
  payfastPaymentId: string | null
  metadata: Record<string, string>
  createdAt: string
  updatedAt: string
}

export interface ResumeContact {
  phone: string
  email: string
  city: string
  linkedin: string
}

export interface ResumeExperience {
  title: string
  company: string
  dates: string
  bullets: string[]
}

export interface ResumeEducation {
  degree: string
  institution: string
  year: string
}

export interface GeneratedResume {
  jobRole: string
  name: string
  contact: ResumeContact
  summary: string
  experience: ResumeExperience[]
  education: ResumeEducation[]
  skills: string[]
  certifications: string[]
  error?: string
}

export interface GeneratedResumeDocument {
  name: string
  title: string
  contact: string
  linkedin: string
  summary: string
  experience: Array<{
    title: string
    company: string
    dates: string
    bullets: string[]
  }>
  skills: Array<{
    category: string
    items: string
  }>
  education: Array<{
    degree: string
    institution: string
    year: string
  }>
  certifications: string[]
  languages: string[]
  additional: string
}

export interface ScrapedJob {
  id: string
  matchedRole: string
  matchedRoleKey: string
  role_tag: string
  job_title: string
  company_name: string
  location: string
  job_type: string
  salary: string
  posted_date: string
  description_snippet: string
  apply_link: string
  source: string
  sourceProvider: string
  sourcePlatform: string
  relevanceScore: number
  applyState: ApplyState
  documentRoleKey: string
}
