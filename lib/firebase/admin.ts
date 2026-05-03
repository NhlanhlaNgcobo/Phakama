import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

function required(name: string) {
  const value = process.env[name]
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

function getPrivateKey() {
  return required('FIREBASE_PRIVATE_KEY').replace(/\\n/g, '\n')
}

function getAdminApp() {
  if (getApps().length) {
    return getApps()[0]
  }

  return initializeApp({
    credential: cert({
      projectId: required('FIREBASE_PROJECT_ID'),
      clientEmail: required('FIREBASE_CLIENT_EMAIL'),
      privateKey: getPrivateKey(),
    }),
    storageBucket: required('FIREBASE_STORAGE_BUCKET'),
  })
}

export function getAdminAuth() {
  return getAuth(getAdminApp())
}

export function getAdminDb() {
  return getFirestore(getAdminApp())
}

export function getAdminStorageBucket() {
  return getStorage(getAdminApp()).bucket()
}
