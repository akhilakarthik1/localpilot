import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * Supabase mode is enabled only when BOTH public env vars are present.
 * The anon key is safe in the browser; the service-role key must NEVER be
 * used here. All authorization is enforced by RLS + SECURITY DEFINER RPCs.
 */
const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error('Supabase is not configured for this build.')
  }
  return supabase
}
