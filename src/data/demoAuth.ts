import { uuid } from '@/lib/utils'
import type { Profile } from '@/types'
import { hashDemoPassword, type DemoUser } from './demoDb'
import { getDemoDb, resetDemoStore, saveDemoDb } from './demoStore'

function toProfile(user: DemoUser): Profile {
  const { passwordHash: _passwordHash, ...profile } = user
  return profile
}

export interface DemoAuthResult {
  profile: Profile
}

export async function demoGetCurrentUser(): Promise<Profile | null> {
  const db = await getDemoDb()
  if (!db.sessionUserId) return null
  const user = db.users.find((entry) => entry.id === db.sessionUserId)
  return user ? toProfile(user) : null
}

export async function demoSignIn(email: string, password: string): Promise<DemoAuthResult> {
  const db = await getDemoDb()
  const normalized = email.trim().toLowerCase()
  const user = db.users.find((entry) => entry.email.toLowerCase() === normalized)
  if (!user) {
    throw new Error('No demo account found with that email.')
  }
  const hash = await hashDemoPassword(password)
  if (hash !== user.passwordHash) {
    throw new Error('Incorrect password. Use the demo password shown on this page.')
  }
  db.sessionUserId = user.id
  await saveDemoDb(db)
  return { profile: toProfile(user) }
}

export async function demoSignUp(input: {
  fullName: string
  email: string
  password: string
  phone: string
}): Promise<DemoAuthResult> {
  const db = await getDemoDb()
  const normalized = input.email.trim().toLowerCase()
  if (db.users.some((entry) => entry.email.toLowerCase() === normalized)) {
    throw new Error('An account with this email already exists.')
  }
  const user: DemoUser = {
    id: uuid(),
    email: normalized,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    avatarUrl: null,
    isSuperAdmin: false,
    createdAt: new Date().toISOString(),
    passwordHash: await hashDemoPassword(input.password),
  }
  db.users.push(user)
  db.sessionUserId = user.id
  await saveDemoDb(db)
  return { profile: toProfile(user) }
}

export async function demoSignOut(): Promise<void> {
  const db = await getDemoDb()
  db.sessionUserId = null
  await saveDemoDb(db)
}

export async function demoChangePassword(password: string): Promise<void> {
  const db = await getDemoDb()
  const user = db.users.find((entry) => entry.id === db.sessionUserId)
  if (!user) throw new Error('Your session has expired. Please sign in again.')
  user.passwordHash = await hashDemoPassword(password)
  await saveDemoDb(db)
}

export async function demoResetAllData(): Promise<void> {
  await resetDemoStore()
}
