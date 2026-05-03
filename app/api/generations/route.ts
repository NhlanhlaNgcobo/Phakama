import { NextRequest } from 'next/server'
import { requireCurrentUser } from '@/lib/server/auth'
import { createGeneration, getLatestResume, listGenerations } from '@/lib/server/firestore'
import { jsonError, jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'
import { createGenerationSchema } from '@/lib/server/validators'
import { processGenerationJob } from '@/lib/server/generation-service'

export async function GET() {
  try {
    const user = await requireCurrentUser()
    const generations = await listGenerations(user.uid)
    return jsonOk({ generations })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unauthorized')
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser()
    const body = createGenerationSchema.parse(await request.json())
    const resume = await getLatestResume(user.uid)
    if (!resume) {
      return jsonError('Upload or build a base CV before generating.', 400)
    }

    const generation = await createGeneration({
      userId: user.uid,
      resumeId: resume.id,
      templateId: body.templateId || resume.templateId,
      requestedRoles: body.requestedRoles,
      jobType: body.jobType,
      location: body.location,
      modelTier: body.modelTier,
    })

    void processGenerationJob(generation.id)
    return jsonOk({ generation }, { status: 202 })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Failed to queue generation.')
  }
}
