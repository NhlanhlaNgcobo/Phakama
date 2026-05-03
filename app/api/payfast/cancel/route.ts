import { cancelPlan } from '@/lib/server/firestore'
import { requireCurrentUser } from '@/lib/server/auth'
import { jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'

export async function POST() {
  try {
    const user = await requireCurrentUser()
    await cancelPlan(user.uid)
    return jsonOk({ ok: true })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unable to cancel plan.')
  }
}
