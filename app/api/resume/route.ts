import { NextRequest } from 'next/server'
import { requireCurrentUser } from '@/lib/server/auth'
import { getLatestResume, saveResume } from '@/lib/server/firestore'
import { jsonError, jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'
import { saveResumeSchema } from '@/lib/server/validators'

export async function GET() {
  try {
    const user = await requireCurrentUser()
    const resume = await getLatestResume(user.uid)
    return jsonOk({ resume })
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : 'Unauthorized', 401)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser()
    const body = saveResumeSchema.parse(await request.json())
    const resume = await saveResume({
      userId: user.uid,
      sourceType: body.sourceType,
      templateId: body.templateId,
      rawText: body.rawText,
      structuredData: body.structuredData,
    })
    return jsonOk({ resume })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unable to save resume.')
  }
}
