import * as React from 'react'
import { Resend } from 'resend'
import { createClient } from '@/lib/supabase/server'
import {
  Html, Head, Body, Container, Section, Text, Button, Preview,
  Hr, Heading
} from '@react-email/components'

// Ensure RESEND_API_KEY is available in your .env.local
const resend = new Resend(process.env.RESEND_API_KEY || 're_placeholder')

const BRAND_NAME = 'Phakama'
const BRAND_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://phakama.co.za'

// ── Shared Email Styles ──────────────────────────────────────────────────────
const sBody = { backgroundColor: '#f0f4f8', fontFamily: 'system-ui, sans-serif' }
const sContainer = { backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', margin: '40px auto', padding: '32px', maxWidth: '600px' }
const sH1 = { color: '#1B4F72', fontSize: '24px', fontWeight: '800', margin: '0 0 24px', textAlign: 'center' as const }
const sH2 = { color: '#0f172a', fontSize: '18px', margin: '24px 0 16px', fontWeight: 'bold' }
const sText = { color: '#334155', fontSize: '15px', lineHeight: '1.6', margin: '16px 0' }
const sBtn = { backgroundColor: '#007A4D', borderRadius: '8px', color: '#fff', fontSize: '16px', fontWeight: 'bold', textDecoration: 'none', textAlign: 'center' as const, display: 'block', padding: '14px 24px', margin: '24px auto', maxWidth: '300px' }
const sHr = { borderColor: '#e2e8f0', margin: '32px 0' }
const sFooter = { color: '#64748b', fontSize: '12px', textAlign: 'center' as const }

// ── 1. Welcome Email ─────────────────────────────────────────────────────────
export function WelcomeEmail({ name }: { name: string }) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to Phakama — Let's get you hired!</Preview>
      <Body style={sBody}>
        <Container style={sContainer}>
          <Heading style={sH1}>Welcome to {BRAND_NAME} 🇿🇦</Heading>
          <Text style={sText}>Hi {name},</Text>
          <Text style={sText}>
            We're thrilled to have you! {BRAND_NAME} is your personal AI career assistant. We help you generate highly tailored resumes, compelling cover letters, and match you with open job vacancies across South Africa—all in one click.
          </Text>
          
          <Heading style={sH2}>What you can do right now:</Heading>
          <Text style={sText}>
            ✓ <b>Extract & Polish:</b> Upload your old CV and let our AI optimize it.<br />
            ✓ <b>Batch Apply:</b> Generate up to 10 unique resumes and cover letters instantly.<br />
            ✓ <b>Find Roles:</b> Get a spreadsheet of real jobs hiring right now.
          </Text>

          <Button href={BRAND_URL + '/dashboard'} style={sBtn}>Build My First Application Pack</Button>
          
          <Hr style={sHr} />
          <Text style={sFooter}>The Phakama Team • South Africa</Text>
        </Container>
      </Body>
    </Html>
  )
}

// ── 2. Generation Complete ───────────────────────────────────────────────────
export function GenerationCompleteEmail({
  name, resumeCount, coverLetterCount, jobCount, dashboardUrl
}: { name: string; resumeCount: number; coverLetterCount: number; jobCount: number; dashboardUrl: string }) {
  return (
    <Html>
      <Head />
      <Preview>Your applications are ready — download now</Preview>
      <Body style={sBody}>
        <Container style={sContainer}>
          <Heading style={sH1}>Your Pack is Ready!</Heading>
          <Text style={sText}>Hi {name},</Text>
          <Text style={sText}>Good news! Your tailored job application files have been generated successfully.</Text>
          
          <Section style={{ background: '#f8fafc', padding: '16px', borderRadius: '8px', textAlign: 'center' }}>
            <Text style={{ ...sText, fontWeight: 'bold', margin: 0 }}>
              {resumeCount} Resumes | {coverLetterCount} Cover Letters | {jobCount} Job Listings
            </Text>
          </Section>

          <Text style={sText}>
            <b>💡 Pro Tip:</b> Hit the market quickly! Apply to all these tailored jobs within the next 24 hours to maximize your chances of securing an interview.
          </Text>

          <Button href={dashboardUrl} style={sBtn}>Download ZIP Package</Button>
          
          <Hr style={sHr} />
          <Text style={sFooter}>The Phakama Team</Text>
        </Container>
      </Body>
    </Html>
  )
}

// ── 3. Plan Upgrade ──────────────────────────────────────────────────────────
export function PlanUpgradeEmail({ name, planName, billingDate }: { name: string; planName: string; billingDate: string }) {
  return (
    <Html>
      <Head />
      <Preview>You're on the {planName} plan — welcome to the team</Preview>
      <Body style={sBody}>
        <Container style={sContainer}>
          <Heading style={sH1}>Upgrade Confirmed!</Heading>
          <Text style={sText}>Hi {name},</Text>
          <Text style={sText}>
            You're officially on the <b>{planName}</b> plan! We've unlocked premium AI processing and increased limits on your account immediately.
          </Text>

          <Text style={sText}>
            You now have access to high-tier AI models, bulk job spreadsheets, and faster generation speeds to put your job search on autopilot.
          </Text>

          <Text style={{ ...sText, color: '#64748b', fontSize: '13px' }}>
            Your next billing date will be on: <strong>{billingDate}</strong>.
          </Text>

          <Button href={BRAND_URL + '/dashboard'} style={sBtn}>Go to Dashboard</Button>
          
          <Hr style={sHr} />
          <Text style={sFooter}>The Phakama Team</Text>
        </Container>
      </Body>
    </Html>
  )
}

// ── 4. Monthly Usage Summary ─────────────────────────────────────────────────
export function MonthlySummaryEmail({ name, month, gensRun, targetedRoles }: { name: string; month: string; gensRun: number; targetedRoles: number }) {
  return (
    <Html>
      <Head />
      <Preview>Your {month} job search summary</Preview>
      <Body style={sBody}>
        <Container style={sContainer}>
          <Heading style={sH1}>Your {month} Summary</Heading>
          <Text style={sText}>Hi {name},</Text>
          <Text style={sText}>Here's a look at how actively you attacked the job market this month:</Text>

          <Section style={{ textAlign: 'center', marginBottom: '24px' }}>
            <Text style={{ fontSize: '32px', fontWeight: '800', color: '#2E86AB', margin: 0 }}>{gensRun}</Text>
            <Text style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>Packs Generated</Text>
            
            <Text style={{ fontSize: '32px', fontWeight: '800', color: '#007A4D', marginTop: '16px', marginBottom: 0 }}>{targetedRoles}</Text>
            <Text style={{ fontSize: '14px', color: '#64748b', margin: 0 }}>Unique Roles Targeted</Text>
          </Section>

          <Text style={sText}>
            Keep up the momentum! Consistency is the number one predictor of landing that dream job.
          </Text>

          <Button href={BRAND_URL + '/dashboard'} style={sBtn}>Generate More Applications</Button>
          
          <Hr style={sHr} />
          <Text style={sFooter}>The Phakama Team</Text>
        </Container>
      </Body>
    </Html>
  )
}

// ── 5. Trial/Credit Low ──────────────────────────────────────────────────────
export function CreditLowEmail({ name, planName }: { name: string; planName: string }) {
  return (
    <Html>
      <Head />
      <Preview>You have 1 generation left this month</Preview>
      <Body style={sBody}>
        <Container style={sContainer}>
          <Heading style={sH1}>Credits Running Low</Heading>
          <Text style={sText}>Hi {name},</Text>
          <Text style={sText}>
            You only have <b>1 generation left</b> on your current {planName} plan for this billing cycle.
          </Text>
          <Text style={sText}>
            Don't let your job search pause. Upgrade your plan now to unlock unlimited generations, premium Claude AI processing, and our advanced vacancy aggregator.
          </Text>

          <Button href={BRAND_URL + '/pricing'} style={sBtn}>Upgrade My Plan</Button>
          
          <Hr style={sHr} />
          <Text style={sFooter}>The Phakama Team</Text>
        </Container>
      </Body>
    </Html>
  )
}

// ── Email Logging & Sending ──────────────────────────────────────────────────

export async function sendTransactionalEmail({
  userId,
  toEmail,
  subject,
  emailType,
  reactComponent
}: {
  userId: string;
  toEmail: string;
  subject: string;
  emailType: string;
  reactComponent: React.ReactElement;
}) {
  try {
    // 1. Send via Resend
    const { data: resendData, error: resendErr } = await resend.emails.send({
      from: BRAND_NAME + ' <hello@updates.phakama.co.za>',
      to: [toEmail],
      subject,
      react: reactComponent,
    })

    if (resendErr) {
      console.error('Resend Error:', resendErr)
      throw new Error(resendErr.message)
    }

    // 2. Log to Supabase emails_log
    const supabase = createClient()
    const { error: dbErr } = await supabase
      .from('emails_log')
      .insert({
        user_id: userId,
        email_address: toEmail,
        email_type: emailType,
        subject,
        resend_id: resendData?.id || null,
        status: 'sent'
      })

    if (dbErr) {
      console.error('Failed to log email to Supabase:', dbErr.message)
    }

    return true
  } catch (err) {
    console.error('Failed to send email:', err)
    
    // Log failure
    const supabase = createClient()
    await supabase.from('emails_log').insert({
      user_id: userId,
      email_address: toEmail,
      email_type: emailType,
      subject,
      status: 'failed'
    })

    return false
  }
}
