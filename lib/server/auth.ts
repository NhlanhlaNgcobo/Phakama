import { cookies } from 'next/headers'
import { getAdminAuth } from '@/lib/firebase/admin'
import { isLocalDevMode } from '@/lib/server/runtime'

export const SESSION_COOKIE_NAME = 'zivuse_session'
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 5
const LOCAL_SESSION_PREFIX = 'local:'

export type SessionUser = {
  uid: string
  email?: string | null
}

export async function createSessionCookie(idToken: string) {
  if (isLocalDevMode()) {
    return `${LOCAL_SESSION_PREFIX}${Buffer.from(JSON.stringify({ uid: 'local-user', email: 'local@example.com' })).toString('base64url')}`
  }
  return getAdminAuth().createSessionCookie(idToken, { expiresIn: SESSION_DURATION_MS })
}

export function createLocalSessionCookie(user: SessionUser) {
  return `${LOCAL_SESSION_PREFIX}${Buffer.from(JSON.stringify(user)).toString('base64url')}`
}

export async function getCurrentUser() {
  const session = cookies().get(SESSION_COOKIE_NAME)?.value
  if (!session) {
    return null
  }

  if (isLocalDevMode() && session.startsWith(LOCAL_SESSION_PREFIX)) {
    try {
      const payload = session.slice(LOCAL_SESSION_PREFIX.length)
      return JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as SessionUser
    } catch {
      return null
    }
  }

  try {
    return await getAdminAuth().verifySessionCookie(session, true)
  } catch {
    return null
  }
}

export async function requireCurrentUser() {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  return user
}
