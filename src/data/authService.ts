import type { Profile } from '@/types'
import {
  demoChangePassword,
  demoGetCurrentUser,
  demoSignIn,
  demoSignOut,
  demoSignUp,
} from './demoAuth'
import { isSupabaseConfigured, requireSupabase, supabase } from './supabaseClient'

export interface SignUpInput {
  fullName: string
  email: string
  password: string
  phone: string
}

export type Unsubscribe = () => void

export interface AuthService {
  readonly mode: 'demo' | 'supabase'
  getCurrentUser(): Promise<Profile | null>
  signIn(email: string, password: string): Promise<void>
  signUp(input: SignUpInput): Promise<{ needsEmailConfirmation: boolean }>
  signOut(): Promise<void>
  changePassword(password: string): Promise<void>
  sendPasswordReset(email: string): Promise<void>
  updatePassword(password: string): Promise<void>
  onAuthChange(callback: () => void): Unsubscribe
}

const demoAuthService: AuthService = {
  mode: 'demo',
  getCurrentUser: demoGetCurrentUser,
  async signIn(email, password) {
    await demoSignIn(email, password)
  },
  async signUp(input) {
    await demoSignUp(input)
    return { needsEmailConfirmation: false }
  },
  signOut: demoSignOut,
  changePassword: demoChangePassword,
  async sendPasswordReset() {
    throw new Error(
      'Password reset emails need Supabase mode. Demo accounts can reset demo data from Settings.',
    )
  },
  async updatePassword(password) {
    await demoChangePassword(password)
  },
  onAuthChange() {
    // Demo sessions only change through this tab's UI; contexts refresh manually.
    return () => undefined
  },
}

const supabaseAuthService: AuthService = {
  mode: 'supabase',
  async getCurrentUser() {
    const client = requireSupabase()
    const { data, error } = await client.auth.getUser()
    if (error || !data.user) return null
    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle()
    if (profileError || !profile) return null
    return {
      id: profile.id,
      email: profile.email ?? '',
      fullName: profile.full_name ?? '',
      phone: profile.phone ?? '',
      avatarUrl: profile.avatar_url ?? null,
      isSuperAdmin: Boolean(profile.is_super_admin),
      createdAt: profile.created_at,
    }
  },
  async signIn(email, password) {
    const { error } = await requireSupabase().auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) throw new Error(error.message)
  },
  async signUp(input) {
    const { data, error } = await requireSupabase().auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: { full_name: input.fullName.trim(), phone: input.phone.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) throw new Error(error.message)
    return { needsEmailConfirmation: !data.session }
  },
  async signOut() {
    const { error } = await requireSupabase().auth.signOut()
    if (error) throw new Error(error.message)
  },
  async changePassword(password) {
    const { error } = await requireSupabase().auth.updateUser({ password })
    if (error) throw new Error(error.message)
  },
  async sendPasswordReset(email) {
    const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/reset`,
    })
    if (error) throw new Error(error.message)
  },
  async updatePassword(password) {
    const { error } = await requireSupabase().auth.updateUser({ password })
    if (error) throw new Error(error.message)
  },
  onAuthChange(callback) {
    const { data } = requireSupabase().auth.onAuthStateChange(() => {
      callback()
    })
    return () => data.subscription.unsubscribe()
  },
}

export const authService: AuthService = isSupabaseConfigured
  ? supabaseAuthService
  : demoAuthService

export { supabase }
