import { FieldValue } from 'firebase-admin/firestore'
import {
  PLAN_LIMITS,
  type GeneratedResumeDocument,
  type GenerationRecord,
  type JobType,
  type ModelTier,
  type PaymentRecord,
  type Plan,
  type ResumeRecord,
  type UserProfile,
} from '@/lib/domain'
import { getAdminDb } from '@/lib/firebase/admin'
import type { ResumeTemplate } from '@/lib/resume-templates'
import { localId, readLocalStore, updateLocalStore } from '@/lib/server/local-store'
import { isLocalDevMode } from '@/lib/server/runtime'

function nowIso() {
  return new Date().toISOString()
}

export function usersCollection() {
  return getAdminDb().collection('users')
}

export function resumesCollection() {
  return getAdminDb().collection('resumes')
}

export function generationsCollection() {
  return getAdminDb().collection('generations')
}

export function paymentsCollection() {
  return getAdminDb().collection('payments')
}

export async function ensureUserProfile(params: {
  uid: string
  email: string
  fullName: string
}) {
  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      const existing = state.users.find((item) => item.id === params.uid)
      const timestamp = nowIso()

      if (!existing) {
        state.users.push({
          id: params.uid,
          email: params.email,
          fullName: params.fullName,
          plan: 'free',
          generationsUsed: 0,
          generationsLimit: PLAN_LIMITS.free,
          locationPreference: null,
          billingStatus: 'inactive',
          createdAt: timestamp,
          updatedAt: timestamp,
        })
        return
      }

      if (!existing.email || !existing.fullName) {
        existing.email = params.email
        existing.fullName = params.fullName
        existing.updatedAt = timestamp
      }
    })
    return
  }

  const ref = usersCollection().doc(params.uid)
  const snapshot = await ref.get()
  const timestamp = nowIso()

  if (!snapshot.exists) {
    const profile: UserProfile = {
      id: params.uid,
      email: params.email,
      fullName: params.fullName,
      plan: 'free',
      generationsUsed: 0,
      generationsLimit: PLAN_LIMITS.free,
      locationPreference: null,
      billingStatus: 'inactive',
      createdAt: timestamp,
      updatedAt: timestamp,
    }
    await ref.set(profile)
  } else if (!snapshot.data()?.email || !snapshot.data()?.fullName) {
    await ref.set(
      {
        email: params.email,
        fullName: params.fullName,
        updatedAt: timestamp,
      },
      { merge: true }
    )
  }
}

export async function upsertDemoProfile(params: {
  uid: string
  email: string
  fullName: string
}) {
  const timestamp = nowIso()
  const profile: UserProfile = {
    id: params.uid,
    email: params.email,
    fullName: params.fullName,
    plan: 'pro',
    generationsUsed: 0,
    generationsLimit: PLAN_LIMITS.pro,
    locationPreference: 'Johannesburg',
    billingStatus: 'active',
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      const existing = state.users.find((item) => item.id === params.uid)
      if (existing) {
        existing.email = params.email
        existing.fullName = params.fullName
        existing.plan = 'pro'
        existing.generationsUsed = 0
        existing.generationsLimit = PLAN_LIMITS.pro
        existing.locationPreference = existing.locationPreference || 'Johannesburg'
        existing.billingStatus = 'active'
        existing.updatedAt = timestamp
        return
      }

      state.users.push(profile)
    })
    return
  }

  const existing = await getUserProfile(params.uid)

  await usersCollection().doc(params.uid).set(
    existing
      ? {
          email: params.email,
          fullName: params.fullName,
          plan: 'pro',
          generationsUsed: 0,
          generationsLimit: PLAN_LIMITS.pro,
          locationPreference: existing.locationPreference || 'Johannesburg',
          billingStatus: 'active',
          updatedAt: timestamp,
        }
      : profile,
    { merge: true }
  )
}

export async function getUserProfile(uid: string) {
  if (isLocalDevMode()) {
    const state = await readLocalStore()
    return state.users.find((item) => item.id === uid) || null
  }

  const snapshot = await usersCollection().doc(uid).get()
  return snapshot.exists ? (snapshot.data() as UserProfile) : null
}

export async function updateUserProfile(uid: string, updates: Partial<Pick<UserProfile, 'fullName' | 'locationPreference'>>) {
  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      const profile = state.users.find((item) => item.id === uid)
      if (!profile) {
        return
      }

      Object.assign(profile, updates, { updatedAt: nowIso() })
    })
    return
  }

  await usersCollection().doc(uid).set(
    {
      ...updates,
      updatedAt: nowIso(),
    },
    { merge: true }
  )
}

export async function saveResume(params: {
  userId: string
  sourceType: ResumeRecord['sourceType']
  templateId: ResumeTemplate
  rawText: string
  structuredData: GeneratedResumeDocument | null
}) {
  const timestamp = nowIso()
  const resume: ResumeRecord = {
    id: isLocalDevMode() ? localId() : resumesCollection().doc().id,
    userId: params.userId,
    sourceType: params.sourceType,
    templateId: params.templateId,
    rawText: params.rawText,
    structuredData: params.structuredData,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      state.resumes.push(resume)
    })
    return resume
  }

  await resumesCollection().doc(resume.id).set(resume)
  return resume
}

export async function getLatestResume(userId: string) {
  if (isLocalDevMode()) {
    const state = await readLocalStore()
    return (
      state.resumes
        .filter((item) => item.userId === userId)
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0] || null
    )
  }

  const snapshot = await resumesCollection()
    .where('userId', '==', userId)
    .orderBy('createdAt', 'desc')
    .limit(1)
    .get()

  return snapshot.empty ? null : (snapshot.docs[0].data() as ResumeRecord)
}

export async function ensureDemoResume(params: {
  userId: string
  templateId: ResumeTemplate
  rawText: string
  structuredData: GeneratedResumeDocument
}) {
  const existing = await getLatestResume(params.userId)
  if (existing) {
    return existing
  }

  return saveResume({
    userId: params.userId,
    sourceType: 'builder',
    templateId: params.templateId,
    rawText: params.rawText,
    structuredData: params.structuredData,
  })
}

export async function getResumeById(id: string) {
  if (isLocalDevMode()) {
    const state = await readLocalStore()
    return state.resumes.find((item) => item.id === id) || null
  }

  const snapshot = await resumesCollection().doc(id).get()
  return snapshot.exists ? (snapshot.data() as ResumeRecord) : null
}

export async function listGenerations(userId: string) {
  if (isLocalDevMode()) {
    const state = await readLocalStore()
    return state.generations
      .filter((item) => item.userId === userId)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, 20)
  }

  const snapshot = await generationsCollection()
    .where('userId', '==', userId)
    .orderBy('createdAt', 'desc')
    .limit(20)
    .get()

  return snapshot.docs.map((doc) => doc.data() as GenerationRecord)
}

export async function getGeneration(id: string) {
  if (isLocalDevMode()) {
    const state = await readLocalStore()
    return state.generations.find((item) => item.id === id) || null
  }

  const snapshot = await generationsCollection().doc(id).get()
  return snapshot.exists ? (snapshot.data() as GenerationRecord) : null
}

export async function createGeneration(params: {
  userId: string
  resumeId: string
  templateId: ResumeTemplate
  requestedRoles: string[]
  jobType: JobType
  location: string
  modelTier: ModelTier
}) {
  const profile = await getUserProfile(params.userId)
  if (!profile) {
    throw new Error('User profile not found')
  }
  if (profile.generationsUsed >= profile.generationsLimit) {
    throw new Error('You have reached your monthly generation limit.')
  }

  const timestamp = nowIso()
  const generation: GenerationRecord = {
    id: isLocalDevMode() ? localId() : generationsCollection().doc().id,
    userId: params.userId,
    resumeId: params.resumeId,
    templateId: params.templateId,
    requestedRoles: params.requestedRoles,
    jobType: params.jobType,
    location: params.location,
    modelTier: params.modelTier,
    status: 'queued',
    progressPct: 0,
    progressLabel: "We're preparing your application workspace.",
    fileRefs: null,
    documentMap: [],
    jobs: [],
    jobSearchMeta: null,
    stats: null,
    error: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    expiresAt: null,
  }

  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      state.generations.push(generation)
      const user = state.users.find((item) => item.id === params.userId)
      if (user) {
        user.generationsUsed += 1
        user.updatedAt = timestamp
      }
    })
    return generation
  }

  await generationsCollection().doc(generation.id).set(generation)
  await usersCollection().doc(params.userId).set(
    {
      generationsUsed: FieldValue.increment(1),
      updatedAt: timestamp,
    },
    { merge: true }
  )
  return generation
}

export async function updateGeneration(id: string, updates: Partial<GenerationRecord>) {
  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      const generation = state.generations.find((item) => item.id === id)
      if (!generation) {
        return
      }

      Object.assign(generation, updates, { updatedAt: nowIso() })
    })
    return
  }

  await generationsCollection().doc(id).set(
    {
      ...updates,
      updatedAt: nowIso(),
    },
    { merge: true }
  )
}

export async function createPayment(params: {
  userId: string
  plan: Plan
  amount: number
  metadata: Record<string, string>
}) {
  const timestamp = nowIso()
  const payment: PaymentRecord = {
    id: isLocalDevMode() ? localId() : paymentsCollection().doc().id,
    userId: params.userId,
    provider: 'payfast',
    plan: params.plan,
    status: 'pending',
    amount: params.amount,
    billingPeriodStart: null,
    billingPeriodEnd: null,
    payfastPaymentId: null,
    metadata: params.metadata,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      state.payments.push(payment)
    })
    return payment
  }

  await paymentsCollection().doc(payment.id).set(payment)
  return payment
}

export async function getPayment(id: string) {
  if (isLocalDevMode()) {
    const state = await readLocalStore()
    return state.payments.find((item) => item.id === id) || null
  }

  const snapshot = await paymentsCollection().doc(id).get()
  return snapshot.exists ? (snapshot.data() as PaymentRecord) : null
}

export async function activatePlanFromPayment(params: {
  paymentId: string
  payfastPaymentId: string
  plan: Plan
}) {
  const payment = await getPayment(params.paymentId)
  if (!payment) {
    throw new Error('Payment not found')
  }
  if (payment.status === 'complete') {
    return payment
  }

  const start = new Date()
  const end = new Date(start)
  end.setDate(end.getDate() + 30)
  const now = nowIso()

  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      const paymentRef = state.payments.find((item) => item.id === params.paymentId)
      if (!paymentRef) {
        return
      }

      paymentRef.status = 'complete'
      paymentRef.payfastPaymentId = params.payfastPaymentId
      paymentRef.billingPeriodStart = start.toISOString()
      paymentRef.billingPeriodEnd = end.toISOString()
      paymentRef.updatedAt = now

      const user = state.users.find((item) => item.id === paymentRef.userId)
      if (user) {
        user.plan = params.plan
        user.generationsLimit = PLAN_LIMITS[params.plan]
        user.billingStatus = 'active'
        user.updatedAt = now
      }
    })

    return getPayment(params.paymentId)
  }

  await paymentsCollection().doc(params.paymentId).set(
    {
      status: 'complete',
      payfastPaymentId: params.payfastPaymentId,
      billingPeriodStart: start.toISOString(),
      billingPeriodEnd: end.toISOString(),
      updatedAt: now,
    },
    { merge: true }
  )

  await usersCollection().doc(payment.userId).set(
    {
      plan: params.plan,
      generationsLimit: PLAN_LIMITS[params.plan],
      billingStatus: 'active',
      updatedAt: now,
    },
    { merge: true }
  )

  return getPayment(params.paymentId)
}

export async function cancelPlan(userId: string) {
  if (isLocalDevMode()) {
    await updateLocalStore((state) => {
      const user = state.users.find((item) => item.id === userId)
      if (!user) {
        return
      }

      user.plan = 'free'
      user.generationsLimit = PLAN_LIMITS.free
      user.billingStatus = 'cancelled'
      user.updatedAt = nowIso()
    })
    return
  }

  await usersCollection().doc(userId).set(
    {
      plan: 'free',
      generationsLimit: PLAN_LIMITS.free,
      billingStatus: 'cancelled',
      updatedAt: nowIso(),
    },
    { merge: true }
  )
}
