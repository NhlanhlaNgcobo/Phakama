import { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { authSessionSchema } from '@/lib/server/validators'
import { getAdminAuth } from '@/lib/firebase/admin'
import { createSessionCookie, SESSION_COOKIE_NAME } from '@/lib/server/auth'
import { ensureUserProfile } from '@/lib/server/firestore'
import { jsonErrorFromUnknown } from '@/lib/server/http'

export async function POST(request: NextRequest) {
  try {
    const body = authSessionSchema.parse(await request.json())
    const decoded = await getAdminAuth().verifyIdToken(body.idToken)

    await ensureUserProfile({
      uid: decoded.uid,
      email: decoded.email || '',
      fullName: body.fullName,
    })

    const sessionCookie = await createSessionCookie(body.idToken)
    const response = NextResponse.json({ ok: true })
    response.cookies.set(SESSION_COOKIE_NAME, sessionCookie, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 5,
    })
    return response
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Failed to start session.')
  }
}
