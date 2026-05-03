import { requireCurrentUser } from '@/lib/server/auth'
import { getGeneration } from '@/lib/server/firestore'
import { jsonError, jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'

export async function GET(_: Request, context: { params: { id: string } }) {
  try {
    const user = await requireCurrentUser()
    const generation = await getGeneration(context.params.id)
    if (!generation || generation.userId !== user.uid) {
      return jsonError('Generation not found.', 404)
    }

    return jsonOk({
      jobs: generation.jobs,
      documentMap: generation.documentMap,
      jobSearchMeta: generation.jobSearchMeta,
    })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unauthorized')
  }
}
