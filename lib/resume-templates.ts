export const RESUME_TEMPLATES = ['modern', 'executive', 'compact'] as const

export type ResumeTemplate = (typeof RESUME_TEMPLATES)[number]

export const RESUME_TEMPLATE_OPTIONS: Array<{
  id: ResumeTemplate
  name: string
  description: string
}> = [
  {
    id: 'modern',
    name: 'Modern',
    description: 'Balanced spacing with clear section hierarchy for most professional roles.',
  },
  {
    id: 'executive',
    name: 'Executive',
    description: 'More formal structure with stronger emphasis on summary and leadership history.',
  },
  {
    id: 'compact',
    name: 'Compact',
    description: 'Tighter layout for shorter resumes and high-volume application workflows.',
  },
]

export function getResumeTemplateName(templateId: ResumeTemplate) {
  return RESUME_TEMPLATE_OPTIONS.find((option) => option.id === templateId)?.name || 'Modern'
}
