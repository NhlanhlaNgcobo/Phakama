'use client'

import { useState } from 'react'
import { Check, X, CreditCard, ShieldCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import type { Plan } from '@/lib/supabase/types'

type PaymentMethod = 'payfast' | 'stripe'

interface PlanDef {
  id: Plan
  name: string
  priceZAR: number
  priceUSD: number
  isPopular?: boolean
  features: { inc: boolean; text: string }[]
}

const PLANS: PlanDef[] = [
  {
    id: 'free',
    name: 'Free',
    priceZAR: 0,
    priceUSD: 0,
    features: [
      { inc: true, text: '3 resumes + 3 cover letters per run' },
      { inc: true, text: '1 generation per month' },
      { inc: true, text: 'Watermarked documents' },
      { inc: false, text: 'Job spreadsheet' },
      { inc: false, text: 'Premium AI models' },
    ]
  },
  {
    id: 'starter',
    name: 'Starter',
    priceZAR: 79,
    priceUSD: 5,
    features: [
      { inc: true, text: '5 resumes + 5 cover letters per run' },
      { inc: true, text: '5 generations per month' },
      { inc: true, text: 'Clean documents, no watermark' },
      { inc: true, text: 'Job spreadsheet included' },
      { inc: false, text: 'Premium AI models' },
    ]
  },
  {
    id: 'pro',
    name: 'Pro',
    priceZAR: 149,
    priceUSD: 9,
    isPopular: true,
    features: [
      { inc: true, text: '10 resumes + cover letters per run' },
      { inc: true, text: 'Unlimited generations' },
      { inc: true, text: 'Full job spreadsheet with apply links' },
      { inc: true, text: 'Claude Sonnet AI (fast, high quality)' },
      { inc: true, text: 'Priority processing' },
      { inc: false, text: 'Claude Opus AI' },
    ]
  },
  {
    id: 'career_boost',
    name: 'Career Boost',
    priceZAR: 249,
    priceUSD: 14,
    features: [
      { inc: true, text: 'Everything in Pro' },
      { inc: true, text: 'Claude Opus AI (premium quality)' },
      { inc: true, text: 'Interview prep notes per role' },
      { inc: true, text: 'LinkedIn profile tips' },
      { inc: false, text: 'White-label option' },
    ]
  },
  {
    id: 'agency',
    name: 'Agency',
    priceZAR: 799,
    priceUSD: 45,
    features: [
      { inc: true, text: '5 user seats' },
      { inc: true, text: 'Unlimited generations per seat' },
      { inc: true, text: 'White-label option' },
      { inc: true, text: 'Dedicated support' },
      { inc: true, text: 'Custom templates API' },
    ]
  }
]

export default function PricingPage() {
  const router = useRouter()
  const [method, setMethod] = useState<PaymentMethod>('payfast')
  const [loadingPlan, setLoadingPlan] = useState<Plan | null>(null)

  const handleSubscribe = async (plan: Plan) => {
    if (plan === 'free') {
      router.push('/dashboard')
      return
    }

    setLoadingPlan(plan)
    
    try {
      if (method === 'payfast') {
        const res = await fetch('/api/payfast', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan })
        })
        const data = await res.json()
        if (data.url) {
          window.location.href = data.url
        }
      } else {
        const res = await fetch('/api/stripe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plan })
        })
        const data = await res.json()
        if (data.url) {
          window.location.href = data.url
        }
      }
    } catch (err) {
      console.error('Checkout error:', err)
      alert('Failed to initiate checkout. Please try again.')
      setLoadingPlan(null)
    }
  }

  const isZar = method === 'payfast'
  const currency = isZar ? 'R' : '$'
  
  return (
    <div className="pricing-bg">
      <div className="container">
        
        <div className="header">
          <h1 className="title">Select your Phakama Plan</h1>
          <p className="subtitle">
            Flexible pricing for job seekers everywhere.
            Upgrades take effect immediately.
          </p>

          <div className="toggle-group">
            <button 
              className={`toggle-btn ${method === 'payfast' ? 'active' : ''}`}
              onClick={() => setMethod('payfast')}
            >
              <Image src="https://cdn.payfast.co.za/site/assets/images/payfast-logo.svg" alt="PayFast" width={80} height={20} loading="lazy" style={{ filter: method !== 'payfast' ? 'grayscale(100%)' : 'none' }} />
              <span>(ZAR)</span>
            </button>
            <button 
              className={`toggle-btn ${method === 'stripe' ? 'active' : ''}`}
              onClick={() => setMethod('stripe')}
            >
              <CreditCard size={20} />
              <span>Stripe (USD)</span>
            </button>
          </div>
        </div>

        <div className="cards-grid">
          {PLANS.map((plan) => {
            const price = isZar ? plan.priceZAR : plan.priceUSD
            
            return (
              <div key={plan.id} className={`pricing-card ${plan.isPopular ? 'popular' : ''}`}>
                {plan.isPopular && <div className="badge">Most Popular</div>}
                <div className="card-top">
                  <h3 className="plan-name">{plan.name}</h3>
                  <div className="price-wrap">
                    <span className="currency">{currency}</span>
                    <span className="price">{price}</span>
                    <span className="period">/mo</span>
                  </div>
                </div>

                <ul className="features">
                  {plan.features.map((ft, i) => (
                    <li key={i} className={ft.inc ? 'inc' : 'exc'}>
                      {ft.inc ? <Check size={18} className="icon-check" /> : <X size={18} className="icon-x" />}
                      {ft.text}
                    </li>
                  ))}
                </ul>

                <button 
                  className={`subscribe-btn ${plan.isPopular ? 'btn-pop' : 'btn-std'} ${plan.id === 'free' ? 'btn-free' : ''}`}
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={!!loadingPlan}
                >
                  {loadingPlan === plan.id ? 'Redirecting...' : plan.id === 'free' ? 'Get Started Free' : 'Subscribe'}
                </button>
              </div>
            )
          })}
        </div>
        
        <div className="trust-banner">
          <ShieldCheck size={20} className="trust-icon" />
          <span>Secure AES-256 encrypted payments. You can cancel at any time.</span>
        </div>
      </div>

      <PricingStyles />
    </div>
  )
}

function PricingStyles() {
  return (
    <style suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; }
      
      .pricing-bg {
        padding: 4rem 1rem 6rem;
        min-height: 100vh;
      }
      .container {
        max-width: 1300px; margin: 0 auto;
      }
      
      .header {
        text-align: center; margin-bottom: 4rem;
      }
      .title { font-size: 2.5rem; font-weight: 800; color: #1B4F72; margin: 0 0 1rem; }
      .subtitle { font-size: 1.15rem; color: #64748b; max-width: 600px; margin: 0 auto 2.5rem; }

      .toggle-group {
        display: inline-flex; background: #fff; border: 1.5px solid #e2e8f0;
        border-radius: 99px; padding: 0.35rem; gap: 0.35rem; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
      }
      .toggle-btn {
        display: flex; align-items: center; justify-content: center; gap: 0.5rem;
        padding: 0.75rem 1.5rem; border-radius: 99px; border: none; background: transparent;
        font-size: 0.95rem; font-weight: 700; color: #64748b; cursor: pointer; transition: all 0.2s;
      }
      .toggle-btn:hover:not(.active) { color: #334155; background: #f1f5f9; }
      .toggle-btn.active { background: #e8f4f9; color: #1B4F72; box-shadow: 0 2px 4px rgba(27,79,114,0.1); }
      .toggle-btn img { margin-right: 0.25rem; transition: filter 0.2s; }

      .cards-grid {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 1.5rem;
        align-items: stretch;
      }

      @media (max-width: 1200px) {
        .cards-grid { grid-template-columns: repeat(3, 1fr); }
      }
      @media (max-width: 900px) {
        .cards-grid { grid-template-columns: repeat(2, 1fr); }
      }
      @media (max-width: 600px) {
        .cards-grid { grid-template-columns: 1fr; }
      }

      .pricing-card {
        background: #fff; border-radius: 1.5rem; border: 1.5px solid #e2e8f0;
        padding: 2.25rem 1.75rem; display: flex; flex-direction: column;
        position: relative; transition: all 0.3s;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
      }
      .pricing-card:hover { transform: translateY(-4px); box-shadow: 0 15px 30px -5px rgba(0,0,0,0.08); border-color: #cbd5e1; }
      
      .pricing-card.popular {
        border: 2px solid #2E86AB;
        box-shadow: 0 15px 30px -5px rgba(46,134,171,0.15);
      }
      
      .badge {
        position: absolute; top: -14px; left: 50%; transform: translateX(-50%);
        background: linear-gradient(135deg, #2E86AB, #1B4F72); color: #fff;
        font-size: 0.75rem; font-weight: 800; padding: 0.3rem 1rem;
        border-radius: 99px; text-transform: uppercase; letter-spacing: 0.05em;
        white-space: nowrap;
      }

      .card-top { margin-bottom: 2rem; text-align: left; }
      .plan-name { font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0 0 0.5rem; }
      
      .price-wrap { display: flex; align-items: baseline; gap: 0.2rem; }
      .currency { font-size: 1.25rem; font-weight: 700; color: #334155; }
      .price { font-size: 2.75rem; font-weight: 800; color: #0f172a; line-height: 1; }
      .period { font-size: 0.95rem; font-weight: 500; color: #64748b; }

      .features { list-style: none; padding: 0; margin: 0 0 2rem; flex: 1; display: flex; flex-direction: column; gap: 1rem; }
      .features li { display: flex; align-items: flex-start; gap: 0.75rem; font-size: 0.92rem; line-height: 1.4; }
      .features .inc { color: #334155; }
      .features .exc { color: #94a3b8; text-decoration: line-through; }
      
      .icon-check { color: #007A4D; flex-shrink: 0; margin-top: 0.1rem; }
      .icon-x { color: #cbd5e1; flex-shrink: 0; margin-top: 0.1rem; }

      .subscribe-btn {
        width: 100%; border: none; border-radius: 1rem; padding: 1.1rem;
        font-size: 1.05rem; font-weight: 700; cursor: pointer; transition: all 0.2s;
        display: flex; align-items: center; justify-content: center;
      }
      
      .btn-std { background: #f1f5f9; color: #1B4F72; }
      .btn-std:hover { background: #e2e8f0; }

      .btn-pop { background: linear-gradient(135deg, #2E86AB, #1B4F72); color: #fff; box-shadow: 0 4px 12px rgba(46,134,171,0.3); }
      .btn-pop:hover { box-shadow: 0 6px 16px rgba(46,134,171,0.4); filter: brightness(1.05); }

      .btn-free { background: #fff; border: 1.5px solid #cbd5e1; color: #475569; }
      .btn-free:hover { background: #f8fafc; border-color: #94a3b8; }

      .subscribe-btn:disabled { opacity: 0.6; cursor: not-allowed; }

      .trust-banner {
        margin-top: 4rem; display: flex; align-items: center; justify-content: center;
        gap: 0.6rem; color: #64748b; font-size: 0.95rem; font-weight: 500;
        background: #e8f4f9; border: 1px dashed #bae6fd; padding: 1rem; border-radius: 0.85rem; width: fit-content; margin-inline: auto;
      }
      .trust-icon { color: #007A4D; }
    ` }} />
  )
}
