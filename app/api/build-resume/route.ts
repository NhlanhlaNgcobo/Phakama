import { NextRequest } from 'next/server'
import type { GeneratedResumeDocument } from '@/lib/domain'
import { jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'
import { builderAnswersSchema } from '@/lib/server/validators'

function buildFallbackResume(answers: Record<string, string>): GeneratedResumeDocument {
  const contactLine = answers.q3_contact || ''
  const educationValue = answers.q13_institution || ''
  const educationYearMatch = educationValue.match(/(19|20)\d{2}/)

  return {
    name: answers.q1_name || 'Candidate',
    title: answers.q5_target_role || 'Professional',
    contact: contactLine,
    linkedin: answers.q4_linkedin || '',
    summary: `${answers.q1_name || 'This candidate'} is targeting ${answers.q5_target_role || 'a new role'} in ${answers.q6_industry || 'their field'} and brings practical experience, strong communication, delivery discipline, and a clear base for tailoring into role-specific applications.`,
    experience: [
      {
        title: answers.q7_recent_job || 'Recent Role',
        company: answers.q11_company || 'Current Employer',
        dates: answers.q8_dates || '',
        bullets: [
          answers.q9_duties || 'Delivered core responsibilities consistently.',
          answers.q10_achievements || 'Contributed measurable value in role execution.',
        ],
      },
    ],
    skills: [
      {
        category: 'Core Skills',
        items: answers.q15_hard_skills || 'Communication, organisation, execution',
      },
    ],
    education: [
      {
        degree: answers.q12_education || '',
        institution: educationValue.replace(/\b(19|20)\d{2}\b/, '').replace(/,\s*$/, '').trim(),
        year: educationYearMatch?.[0] || '',
      },
    ],
    certifications: answers.q14_certifications ? [answers.q14_certifications] : [],
    languages: answers.q17_languages ? [answers.q17_languages] : [],
    additional: answers.q20_additional || '',
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as { answers?: Record<string, string> }
    const answers = builderAnswersSchema.parse(payload.answers || {})
    return jsonOk({ resume: buildFallbackResume(answers) })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unable to build resume.')
  }
}
