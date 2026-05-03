import crypto from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { GenerationRecord, PaymentRecord, ResumeRecord, UserProfile } from '@/lib/domain'

type LocalStoreState = {
  credentials: Array<{
    userId: string
    email: string
    password: string
  }>
  users: UserProfile[]
  resumes: ResumeRecord[]
  generations: GenerationRecord[]
  payments: PaymentRecord[]
}

const STORE_DIR = path.join(process.cwd(), '.zivuse-local')
const STORE_PATH = path.join(STORE_DIR, 'store.json')

const EMPTY_STATE: LocalStoreState = {
  credentials: [],
  users: [],
  resumes: [],
  generations: [],
  payments: [],
}

async function ensureStoreDir() {
  await mkdir(STORE_DIR, { recursive: true })
}

export async function readLocalStore() {
  await ensureStoreDir()

  try {
    const raw = await readFile(STORE_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<LocalStoreState>
    return {
      credentials: parsed.credentials || [],
      users: parsed.users || [],
      resumes: parsed.resumes || [],
      generations: parsed.generations || [],
      payments: parsed.payments || [],
    } satisfies LocalStoreState
  } catch {
    return structuredClone(EMPTY_STATE)
  }
}

export async function writeLocalStore(state: LocalStoreState) {
  await ensureStoreDir()
  await writeFile(STORE_PATH, JSON.stringify(state, null, 2), 'utf-8')
}

export async function updateLocalStore<T>(updater: (state: LocalStoreState) => T | Promise<T>) {
  const state = await readLocalStore()
  const result = await updater(state)
  await writeLocalStore(state)
  return result
}

export function localId() {
  return crypto.randomUUID()
}
