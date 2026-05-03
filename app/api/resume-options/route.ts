import { JOB_TYPES, MODEL_TIERS } from '@/lib/domain'
import { RESUME_TEMPLATE_OPTIONS } from '@/lib/resume-templates'
import { jsonOk } from '@/lib/server/http'

export async function GET() {
  return jsonOk({
    templates: RESUME_TEMPLATE_OPTIONS,
    modelTiers: MODEL_TIERS,
    jobTypes: JOB_TYPES,
    jobSources: [
      {
        id: 'serpapi_google_jobs',
        name: 'Google Jobs via SerpApi',
      },
      {
        id: 'adzuna',
        name: 'Adzuna',
      },
    ],
  })
}
