import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import Stripe from 'stripe'

// Initialize Stripe with secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2023-10-16' as any, // specify API version or leave default
})

// Map plan names to Stripe Price IDs via environment variables
const STRIPE_PRICES: Record<string, string> = {
  starter: process.env.STRIPE_PRICE_STARTER || 'price_starter_placeholder',
  pro: process.env.STRIPE_PRICE_PRO || 'price_pro_placeholder',
  career_boost: process.env.STRIPE_PRICE_CAREER_BOOST || 'price_career_boost_placeholder',
  agency: process.env.STRIPE_PRICE_AGENCY || 'price_agency_placeholder',
}

export async function POST(req: NextRequest) {
  try {
    // ── Webhook processing? ──────────────────────────────────────────────────
    const signature = req.headers.get('stripe-signature')
    
    // If it has a signature, it's the webhook payload
    if (signature) {
      const rawBody = await req.text()
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || ''

      let event
      try {
        event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)
      } catch (err: any) {
        return new Response(`Webhook Error: ${err.message}`, { status: 400 })
      }

      const supabase = createClient()
      
      // Handle successful checkout
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object as any

        const userId = session.metadata?.userId
        const plan = session.metadata?.plan

        if (userId && plan) {
          const limitMap: Record<string, number> = {
            starter: 5, pro: 9999, career_boost: 9999, agency: 99999
          }

          const limit = limitMap[plan] || 1
          
          await supabase
            .from('users')
            .update({
              plan: plan,
              generations_limit: limit
            })
            .eq('id', userId)
        }
      }

      return new Response('OK', { status: 200 })
    }

    // ── Generate Checkout Session ────────────────────────────────────────────
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let body
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
    }

    const { plan } = body
    if (!plan || !STRIPE_PRICES[plan]) {
      return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 })
    }

    const priceId = STRIPE_PRICES[plan]
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin

    // Create Checkout Sessions
    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      customer_email: user.email || undefined,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${baseUrl}/dashboard?payment=success`,
      cancel_url: `${baseUrl}/pricing?payment=cancel`,
      metadata: {
        userId: user.id,
        plan: plan,
      },
    })

    return NextResponse.json({ url: checkoutSession.url }, { status: 200 })

  } catch (err: unknown) {
    console.error('Stripe Error:', err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
