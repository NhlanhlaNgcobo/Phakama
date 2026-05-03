import { ZodError } from 'zod'

export function jsonOk(data: unknown, init?: ResponseInit) {
  return Response.json(data, { status: 200, ...init })
}

export function jsonError(message: string, status = 400) {
  return Response.json({ error: message }, { status })
}

export function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function getErrorStatus(error: unknown) {
  if (error instanceof ZodError) {
    return 422
  }

  if (!(error instanceof Error)) {
    return 400
  }

  const message = error.message.toLowerCase()

  if (message.includes('unauthorized')) {
    return 401
  }
  if (message.includes('not found')) {
    return 404
  }
  if (message.includes('limit') || message.includes('already exists') || message.includes('conflict')) {
    return 409
  }
  if (message.includes('not configured') || message.includes('missing required environment variable')) {
    return 500
  }

  return 400
}

export function jsonErrorFromUnknown(error: unknown, fallback: string) {
  return jsonError(getErrorMessage(error, fallback), getErrorStatus(error))
}
