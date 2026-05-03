import { NextRequest, NextResponse } from 'next/server'
import { createLocalSessionCookie, SESSION_COOKIE_NAME } from '@/lib/server/auth'
import { ensureUserProfile } from '@/lib/server/firestore'
import { localId, updateLocalStore } from '@/lib/server/local-store'
import { jsonError, jsonErrorFromUnknown } from '@/lib/server/http'
import { isLocalDevMode } from '@/lib/server/runtime'
import { z } from 'zod'

const localAuthSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('signup'),
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email(),
    password: z.string().min(8).max(120),
  }),
  z.object({
    action: z.literal('login'),
    email: z.string().trim().email(),
    password: z.string().min(1).max(120),
  }),
  z.object({
    action: z.literal('reset'),
    email: z.string().trim().email(),
  }),
])

function setSessionCookie(response: NextResponse, user: { uid: string; email: string }) {
  response.cookies.set(SESSION_COOKIE_NAME, createLocalSessionCookie({ uid: user.uid, email: user.email }), {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: 60 * 60 * 24 * 5,
  })
}

export async function POST(request: NextRequest) {
  try {
    if (!isLocalDevMode()) {
      return jsonError('Local auth is only available in local development mode.', 403)
    }

    const body = localAuthSchema.parse(await request.json())

    if (body.action === 'signup') {
      const email = body.email.toLowerCase()
      const uid = localId()

      await updateLocalStore(async (state) => {
        const existing = state.credentials.find((item) => item.email.toLowerCase() === email)
        if (existing) {
          throw new Error('An account with that email already exists.')
        }

        state.credentials.push({
          userId: uid,
          email,
          password: body.password,
        })
      })

      await ensureUserProfile({
        uid,
        email,
        fullName: body.fullName,
      })

      const response = NextResponse.json({ ok: true, redirectTo: '/onboarding' })
      setSessionCookie(response, { uid, email })
      return response
    }

    if (body.action === 'login') {
      const email = body.email.toLowerCase()
      let matchedUserId = ''

      await updateLocalStore(async (state) => {
        const existing = state.credentials.find((item) => item.email.toLowerCase() === email)
        if (!existing || existing.password !== body.password) {
          throw new Error('Incorrect email or password.')
        }

        matchedUserId = existing.userId
      })

      if (!matchedUserId) {
        throw new Error('Incorrect email or password.')
      }

      const response = NextResponse.json({ ok: true, redirectTo: '/dashboard' })
      setSessionCookie(response, { uid: matchedUserId, email })
      return response
    }

    await updateLocalStore(async (state) => {
      const existing = state.credentials.find((item) => item.email.toLowerCase() === body.email.toLowerCase())
      if (!existing) {
        throw new Error('No local account found for that email.')
      }
    })

    return NextResponse.json({
      ok: true,
      message: 'Local reset is simulated in development. Use your existing password or create a new local account if needed.',
    })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unable to complete local authentication.')
  }
}
