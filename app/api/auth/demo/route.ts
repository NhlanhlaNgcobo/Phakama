import { NextResponse } from 'next/server'
import { getAdminAuth } from '@/lib/firebase/admin'
import type { GeneratedResumeDocument } from '@/lib/domain'
import { createLocalSessionCookie, SESSION_COOKIE_NAME } from '@/lib/server/auth'
import { ensureDemoResume, upsertDemoProfile } from '@/lib/server/firestore'
import { jsonError, jsonErrorFromUnknown, jsonOk } from '@/lib/server/http'
import { isLocalDevMode } from '@/lib/server/runtime'

const DEMO_EMAIL = 'demo@zivuse.co.za'
const DEMO_NAME = 'Zivuse Demo'

const DEMO_RESUME: GeneratedResumeDocument = {
  name: 'Zivuse Demo',
  title: 'Operations and Customer Success Specialist',
  contact: 'demo@zivuse.co.za | +27 72 000 0000 | Johannesburg, South Africa',
  linkedin: 'linkedin.com/in/zivuse-demo',
  summary:
    'Organized customer success and operations specialist with experience supporting high-volume client workflows, onboarding, reporting, and service delivery across digital teams.',
  experience: [
    {
      title: 'Customer Success Specialist',
      company: 'Northstar Talent Services',
      dates: '2022 - Present',
      bullets: [
        'Managed applicant support workflows and client communication across multiple open roles.',
        'Improved turnaround times by standardizing onboarding checklists and follow-up sequences.',
        'Prepared reporting packs for internal stakeholders and hiring partners.',
      ],
    },
    {
      title: 'Operations Coordinator',
      company: 'Blue Mesa Digital',
      dates: '2019 - 2022',
      bullets: [
        'Coordinated scheduling, document quality control, and CRM updates for a growing services team.',
        'Tracked service metrics and escalations to improve team response quality.',
      ],
    },
  ],
  skills: [
    { category: 'Operations', items: 'Workflow coordination, reporting, process documentation' },
    { category: 'Customer Success', items: 'Client communication, onboarding, stakeholder support' },
    { category: 'Tools', items: 'Google Workspace, Excel, CRM administration, ticketing systems' },
  ],
  education: [
    {
      degree: 'National Diploma in Business Management',
      institution: 'University of Johannesburg',
      year: '2018',
    },
  ],
  certifications: ['Customer Success Foundations'],
  languages: ['English', 'isiZulu'],
  additional: 'Available for hybrid and remote roles across Gauteng.',
}

const DEMO_RAW_TEXT = `
Zivuse Demo
Operations and Customer Success Specialist
Johannesburg, South Africa | demo@zivuse.co.za | +27 72 000 0000 | linkedin.com/in/zivuse-demo

Professional Summary
Organized customer success and operations specialist with experience supporting high-volume client workflows, onboarding, reporting, and service delivery across digital teams.

Experience
Customer Success Specialist | Northstar Talent Services | 2022 - Present
- Managed applicant support workflows and client communication across multiple open roles.
- Improved turnaround times by standardizing onboarding checklists and follow-up sequences.
- Prepared reporting packs for internal stakeholders and hiring partners.

Operations Coordinator | Blue Mesa Digital | 2019 - 2022
- Coordinated scheduling, document quality control, and CRM updates for a growing services team.
- Tracked service metrics and escalations to improve team response quality.

Education
National Diploma in Business Management | University of Johannesburg | 2018

Skills
Workflow coordination, reporting, process documentation, client communication, onboarding, Google Workspace, Excel, CRM administration.
`.trim()

function demoEnabled() {
  return process.env.DEMO_ACCOUNT_ENABLED === 'true' || process.env.NODE_ENV !== 'production'
}

export async function POST() {
  try {
    if (!demoEnabled()) {
      return jsonError('Demo account access is disabled.', 403)
    }

    if (isLocalDevMode()) {
      const uid = 'demo-user'

      await upsertDemoProfile({
        uid,
        email: DEMO_EMAIL,
        fullName: DEMO_NAME,
      })

      await ensureDemoResume({
        userId: uid,
        templateId: 'modern',
        rawText: DEMO_RAW_TEXT,
        structuredData: DEMO_RESUME,
      })

      const response = NextResponse.json({
        ok: true,
        fullName: DEMO_NAME,
        email: DEMO_EMAIL,
        redirectTo: '/dashboard',
        sessionStarted: true,
      })

      response.cookies.set(SESSION_COOKIE_NAME, createLocalSessionCookie({ uid, email: DEMO_EMAIL }), {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        path: '/',
        maxAge: 60 * 60 * 24 * 5,
      })

      return response
    }

    const adminAuth = getAdminAuth()
    let user

    try {
      user = await adminAuth.getUserByEmail(DEMO_EMAIL)
      if (user.displayName !== DEMO_NAME || user.disabled) {
        user = await adminAuth.updateUser(user.uid, {
          displayName: DEMO_NAME,
          disabled: false,
        })
      }
    } catch {
      user = await adminAuth.createUser({
        email: DEMO_EMAIL,
        displayName: DEMO_NAME,
        emailVerified: true,
      })
    }

    await upsertDemoProfile({
      uid: user.uid,
      email: DEMO_EMAIL,
      fullName: DEMO_NAME,
    })

    await ensureDemoResume({
      userId: user.uid,
      templateId: 'modern',
      rawText: DEMO_RAW_TEXT,
      structuredData: DEMO_RESUME,
    })

    const customToken = await adminAuth.createCustomToken(user.uid)

    return jsonOk({
      customToken,
      email: DEMO_EMAIL,
      fullName: DEMO_NAME,
    })
  } catch (error) {
    return jsonErrorFromUnknown(error, 'Unable to create demo account.')
  }
}
