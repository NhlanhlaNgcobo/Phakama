export type Plan = 'free' | 'starter' | 'pro' | 'career_boost' | 'agency'

export type JobType = 'remote' | 'hybrid' | 'permanent' | 'contract' | 'part-time' | 'any'

export type GenerationStatus = 'processing' | 'complete' | 'failed'

export interface User {
  id: string
  full_name: string | null
  email: string | null
  plan: Plan
  generations_used: number
  generations_limit: number
  created_at: string
}

export interface Resume {
  id: string
  user_id: string
  raw_text: string | null
  structured_data: Record<string, unknown> | null
  created_at: string
}

export interface Generation {
  id: string
  user_id: string
  job_roles: string[]
  job_type: JobType
  location: string | null
  status: GenerationStatus
  zip_url: string | null
  created_at: string
}

export type Database = {
  public: {
    Tables: {
      users: {
        Row: User
        Insert: Omit<User, 'created_at'> & { created_at?: string }
        Update: Partial<Omit<User, 'id'>>
      }
      resumes: {
        Row: Resume
        Insert: Omit<Resume, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<Resume, 'id'>>
      }
      generations: {
        Row: Generation
        Insert: Omit<Generation, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<Generation, 'id'>>
      }
      emails_log: {
        Row: {
          id: string
          user_id: string
          email_address: string
          email_type: string
          subject: string
          resend_id: string | null
          status: string
          created_at: string
        }
        Insert: Omit<{
          id: string
          user_id: string
          email_address: string
          email_type: string
          subject: string
          resend_id: string | null
          status: string
          created_at: string
        }, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Omit<{
          id: string
          user_id: string
          email_address: string
          email_type: string
          subject: string
          resend_id: string | null
          status: string
          created_at: string
        }, 'id'>>
      }
    }
  }
}

// ── AI-generated resume shape (returned by /api/generate-resumes) ──────────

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
  jobRole: string          // injected by the API – not from the LLM
  name: string
  contact: ResumeContact
  summary: string
  experience: ResumeExperience[]
  education: ResumeEducation[]
  skills: string[]
  certifications: string[]
  error?: string           // present only when this individual role failed
}

export type ModelPreference = 'sonnet' | 'opus'

export interface GenerateResumesRequest {
  userId:          string
  resumeText:      string
  jobRoles:        string[]
  jobType:         JobType
  location:        string
  modelPreference: ModelPreference
}

export interface GenerateResumesResponse {
  generationId: string
  resumes:      GeneratedResume[]
}

export interface GenerateCoverLettersRequest {
  resumeData:      GeneratedResume[]
  jobRoles:        string[]
  jobType:         JobType
  location:        string
  userName:        string
  modelPreference: ModelPreference
}

export interface GenerateCoverLettersResponse {
  coverLetters: string[]
}

// ── Job Scraping Types (returned by /api/scrape-jobs) ──────────

export interface ScrapedJob {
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
}

export interface ScrapeJobsRequest {
  jobRoles: string[]
  jobType: JobType
  location: string
}

export interface ScrapeJobsResponse {
  jobs: ScrapedJob[]
}
