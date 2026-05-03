import { NextRequest } from 'next/server'
import { requireCurrentUser } from '@/lib/server/auth'
import { getUserProfile, updateUserProfile } from '@/lib/server/firestore'
import { jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'
import { profileUpdateSchema } from '@/lib/server/validators'

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireCurrentUser()
    const body = profileUpdateSchema.parse(await request.json())
    await updateUserProfile(user.uid, body)
    const profile = await getUserProfile(user.uid)
    return jsonOk({ profile })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unable to update profile.')
  }
}
