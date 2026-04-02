import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import crypto from 'crypto'

const PAYFAST_MERCHANT_ID = process.env.PAYFAST_MERCHANT_ID || '10000100'
const PAYFAST_MERCHANT_KEY = process.env.PAYFAST_MERCHANT_KEY || '46f0cd694581a'
const PAYFAST_PASSPHRASE = process.env.PAYFAST_PASSPHRASE || '' // Set in your env

const isDev = process.env.NODE_ENV !== 'production'
const PAYFAST_URL = isDev
  ? 'https://sandbox.payfast.co.za/eng/process'
  : 'https://www.payfast.co.za/eng/process'

// Map plan ID to price
const PLAN_PRICES_ZAR: Record<string, number> = {
  starter: 79,
  pro: 149,
  career_boost: 249,
  agency: 799
}

function generateSignature(data: Record<string, string>, passPhrase = ''): string {
  let pfOutput = ''
  for (const key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      if (data[key] !== '') {
        pfOutput += `${key}=${encodeURIComponent(data[key].trim()).replace(/%20/g, '+')}&`
      }
    }
  }

  let getString = pfOutput.slice(0, -1)
  if (passPhrase !== null && passPhrase !== '') {
    getString += `&passphrase=${encodeURIComponent(passPhrase.trim()).replace(/%20/g, '+')}`
  }

  return crypto.createHash('md5').update(getString).digest('hex')
}

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Is this an ITN callback?
    // Payfast sends ITN via POST using x-www-form-urlencoded
    const contentType = req.headers.get('content-type') || ''
    if (contentType.includes('application/x-www-form-urlencoded')) {
      const textBody = await req.text()
      const searchParams = new URLSearchParams(textBody)
      const itnData: Record<string, string> = {}
      
      searchParams.forEach((val, key) => {
        if (key !== 'signature') {
          itnData[key] = val
        }
      })

      const providedSignature = searchParams.get('signature')
      const calculatedSignature = generateSignature(itnData, PAYFAST_PASSPHRASE)

      if (providedSignature === calculatedSignature) {
        // Validate payment status
        const status = searchParams.get('payment_status')
        const plan = searchParams.get('custom_str1')
        const userId = searchParams.get('custom_str2')

        if (status === 'COMPLETE' && plan && userId) {
          // Upgrade user
          const limitMap: Record<string, number> = {
            starter: 5, pro: 9999, career_boost: 9999, agency: 99999
          }

          const limit = limitMap[plan] || 1
          
          await supabase
            .from('users')
            .update({
              plan: plan as any,
              generations_limit: limit
            })
            .eq('id', userId)
        }
        return new Response('OK', { status: 200 })
      } else {
        return new Response('Invalid Signature', { status: 400 })
      }
    }

    // ── Generate Checkout URL ────────────────────────────────────────────────
    let body
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
    }

    const { plan } = body
    if (!plan || !PLAN_PRICES_ZAR[plan]) {
      return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 })
    }

    const price = PLAN_PRICES_ZAR[plan]
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin

    const payload: Record<string, string> = {
      merchant_id: PAYFAST_MERCHANT_ID,
      merchant_key: PAYFAST_MERCHANT_KEY,
      return_url: `${baseUrl}/dashboard?payment=success`,
      cancel_url: `${baseUrl}/pricing?payment=cancel`,
      notify_url: `${baseUrl}/api/payfast`,
      name_first: 'Phakama',
      name_last: 'User',
      email_address: user.email || '',
      m_payment_id: `PKM-${Date.now()}`,
      amount: price.toFixed(2),
      item_name: `Phakama ${plan} Plan`,
      custom_str1: plan,
      custom_str2: user.id
    }

    const signature = generateSignature(payload, PAYFAST_PASSPHRASE)
    payload['signature'] = signature

    // Since we need to redirect the browser to PayFast with these fields,
    // the easiest way is returning a URL with query strings attached (Payfast supports GET engine).
    const params = new URLSearchParams(payload)
    const url = `${PAYFAST_URL}?${params.toString()}`

    return NextResponse.json({ url }, { status: 200 })

  } catch (err: unknown) {
    console.error('PayFast Error:', err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
