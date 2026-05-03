import type { GenerationStatus } from '@/lib/domain'

const STATUS_LABELS: Record<GenerationStatus, string> = {
  queued: 'Getting started',
  processing: 'In progress',
  complete: 'Ready to review',
  failed: 'Needs attention',
  expired: 'Expired',
}

export function getGenerationStatusLabel(status: GenerationStatus) {
  return STATUS_LABELS[status]
}
