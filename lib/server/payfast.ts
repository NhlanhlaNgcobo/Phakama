import crypto from 'node:crypto'
import { PLAN_LIMITS, type Plan } from '@/lib/domain'

export const PAYFAST_PRICES: Record<Exclude<Plan, 'free'>, number> = {
  starter: 79,
  pro: 149,
}

export function getPayfastUrl() {
  return process.env.PAYFAST_MODE === 'production'
    ? 'https://www.payfast.co.za/eng/process'
    : 'https://sandbox.payfast.co.za/eng/process'
}

export function getBaseUrl(origin?: string) {
  return process.env.NEXT_PUBLIC_APP_URL || origin || 'http://localhost:3000'
}

export function generatePayfastSignature(data: Record<string, string>, passphrase = '') {
  const output = Object.entries(data)
    .filter(([, value]) => value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(value.trim()).replace(/%20/g, '+')}`)
    .join('&')

  const payload = passphrase
    ? `${output}&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, '+')}`
    : output

  return crypto.createHash('md5').update(payload).digest('hex')
}

export function getPlanLimit(plan: Exclude<Plan, 'free'>) {
  return PLAN_LIMITS[plan]
}

