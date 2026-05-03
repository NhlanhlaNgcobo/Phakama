import { requireCurrentUser } from '@/lib/server/auth'
import { getLatestResume, getUserProfile, listGenerations } from '@/lib/server/firestore'
import { jsonError, jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'

export async function GET() {
  try {
    const user = await requireCurrentUser()
    const [profile, resume, generations] = await Promise.all([
      getUserProfile(user.uid),
      getLatestResume(user.uid),
      listGenerations(user.uid),
    ])

    if (!profile) {
      return jsonError('Profile not found.', 404)
    }

    return jsonOk({ profile, resume, generations })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unauthorized')
  }
}
