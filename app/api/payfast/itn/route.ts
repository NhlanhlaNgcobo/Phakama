import { activatePlanFromPayment } from '@/lib/server/firestore'
import { jsonError, jsonErrorFromUnknown } from '@/lib/server/http'
import { generatePayfastSignature } from '@/lib/server/payfast'

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type') || ''
  if (!contentType.includes('application/x-www-form-urlencoded')) {
    return jsonError('Unsupported content type.', 400)
  }

  const body = await request.text()
  const params = new URLSearchParams(body)
  const payload: Record<string, string> = {}
  params.forEach((value, key) => {
    if (key !== 'signature') {
      payload[key] = value
    }
  })

  const providedSignature = params.get('signature') || ''
  const calculatedSignature = generatePayfastSignature(
    payload,
    process.env.PAYFAST_PASSPHRASE || ''
  )

  if (!providedSignature || providedSignature !== calculatedSignature) {
    return new Response('Invalid signature', { status: 400 })
  }

  const paymentStatus = params.get('payment_status')
  const paymentId = params.get('m_payment_id')
  const paymentPlan = params.get('custom_str1')
  const pfPaymentId = params.get('pf_payment_id')

  try {
    if (paymentStatus === 'COMPLETE' && paymentId && paymentPlan && pfPaymentId) {
      await activatePlanFromPayment({
        paymentId,
        payfastPaymentId: pfPaymentId,
        plan: paymentPlan === 'pro' ? 'pro' : 'starter',
      })
    }
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unable to process PayFast notification.')
  }

  return new Response('OK', { status: 200 })
}
