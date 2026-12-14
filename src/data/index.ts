import { isSupabaseConfigured } from './supabaseClient'
import { demoRepo } from './demoRepo'
import { supabaseRepo } from './supabaseRepo'
import type { DataRepo } from './repo'

export const dataRepo: DataRepo = isSupabaseConfigured ? supabaseRepo : demoRepo
export const isDemoMode = dataRepo.mode === 'demo'

export type { DataRepo, CataloguePayload } from './repo'
export { isSupabaseConfigured }
