import { z } from 'zod'
import { JOB_TYPES, MODEL_TIERS } from '@/lib/domain'
import { RESUME_TEMPLATES } from '@/lib/resume-templates'

export const resumeTemplateSchema = z.enum(RESUME_TEMPLATES)

export const authSessionSchema = z.object({
  idToken: z.string().min(1),
  fullName: z.string().min(1).max(120),
})

export const saveResumeSchema = z.object({
  sourceType: z.enum(['upload', 'builder']),
  templateId: resumeTemplateSchema.default('modern'),
  rawText: z.string().min(50).max(100000),
  structuredData: z
    .object({
      name: z.string(),
      title: z.string(),
      contact: z.string(),
      linkedin: z.string(),
      summary: z.string(),
      experience: z.array(
        z.object({
          title: z.string(),
          company: z.string(),
          dates: z.string(),
          bullets: z.array(z.string()),
        })
      ),
      skills: z.array(
        z.object({
          category: z.string(),
          items: z.string(),
        })
      ),
      education: z.array(
        z.object({
          degree: z.string(),
          institution: z.string(),
          year: z.string(),
        })
      ),
      certifications: z.array(z.string()),
      languages: z.array(z.string()),
      additional: z.string(),
    })
    .nullable(),
})

export const createGenerationSchema = z.object({
  requestedRoles: z.array(z.string().trim().min(2).max(80)).min(1).max(10),
  jobType: z.enum(JOB_TYPES),
  location: z.string().trim().min(2).max(120),
  modelTier: z.enum(MODEL_TIERS),
  templateId: resumeTemplateSchema.optional(),
})

export const payfastCheckoutSchema = z.object({
  plan: z.enum(['starter', 'pro']),
})

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  locationPreference: z.string().trim().max(120).nullable(),
})

export const builderAnswersSchema = z.record(z.string(), z.string())
