import { NextRequest } from 'next/server'
import { requireCurrentUser } from '@/lib/server/auth'
import { activatePlanFromPayment, createPayment } from '@/lib/server/firestore'
import { jsonError, jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'
import { payfastCheckoutSchema } from '@/lib/server/validators'
import { PAYFAST_PRICES, generatePayfastSignature, getBaseUrl, getPayfastUrl } from '@/lib/server/payfast'
import { isLocalDevMode } from '@/lib/server/runtime'

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser()
    const body = payfastCheckoutSchema.parse(await request.json())
    const baseUrl = getBaseUrl(request.nextUrl.origin)
    const amount = PAYFAST_PRICES[body.plan]

    const payment = await createPayment({
      userId: user.uid,
      plan: body.plan,
      amount,
      metadata: {},
    })

    if (isLocalDevMode()) {
      await activatePlanFromPayment({
        paymentId: payment.id,
        payfastPaymentId: `local-${payment.id}`,
        plan: body.plan,
      })

      return jsonOk({
        url: `${baseUrl}/account?payment=success&mode=local`,
      })
    }

    const payload: Record<string, string> = {
      merchant_id: process.env.PAYFAST_MERCHANT_ID || '',
      merchant_key: process.env.PAYFAST_MERCHANT_KEY || '',
      return_url: `${baseUrl}/account?payment=success`,
      cancel_url: `${baseUrl}/pricing?payment=cancelled`,
      notify_url: `${baseUrl}/api/payfast/itn`,
      m_payment_id: payment.id,
      amount: amount.toFixed(2),
      item_name: `Zivuse ${body.plan} plan`,
      email_address: user.email || '',
      custom_str1: body.plan,
      custom_str2: user.uid,
    }

    if (!payload.merchant_id || !payload.merchant_key) {
      return jsonError('PayFast is not configured.', 500)
    }

    payload.signature = generatePayfastSignature(payload, process.env.PAYFAST_PASSPHRASE || '')

    return jsonOk({
      url: `${getPayfastUrl()}?${new URLSearchParams(payload).toString()}`,
    })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Failed to start checkout.')
  }
}
