import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { authService, type SignUpInput } from '@/data/authService'
import { dataRepo } from '@/data'
import type { Plan, Profile, Business, Member, Workspace } from '@/types'

type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated' | 'error'

interface AuthContextValue {
  status: AuthStatus
  profile: Profile | null
  business: Business | null
  membership: Member | null
  plan: Plan | null
  isOwner: boolean
  isSuperAdmin: boolean
  isDemo: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<void>
  signUp: (input: SignUpInput) => Promise<{ needsEmailConfirmation: boolean }>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  setWorkspace: (workspace: Workspace) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [workspace, setWorkspaceState] = useState<Workspace | null>(null)
  const [error, setError] = useState<string | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const load = useCallback(async () => {
    setError(null)
    try {
      const profile = await authService.getCurrentUser()
      if (!mounted.current) return
      if (!profile) {
        setWorkspaceState(null)
        setStatus('unauthenticated')
        return
      }
      const ws = await dataRepo.getWorkspace(profile.id)
      if (!mounted.current) return
      setWorkspaceState(ws)
      setStatus('authenticated')
    } catch (err) {
      if (!mounted.current) return
      setError(err instanceof Error ? err.message : 'Could not load your workspace.')
      setWorkspaceState(null)
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    return authService.onAuthChange(() => {
      void load()
    })
  }, [load])

  const signIn = useCallback(
    async (email: string, password: string) => {
      setError(null)
      await authService.signIn(email, password)
      await load()
    },
    [load],
  )

  const signUp = useCallback(
    async (input: SignUpInput) => {
      setError(null)
      const result = await authService.signUp(input)
      if (!result.needsEmailConfirmation) await load()
      return result
    },
    [load],
  )

  const signOut = useCallback(async () => {
    await authService.signOut()
    setWorkspaceState(null)
    setStatus('unauthenticated')
  }, [])

  const setWorkspace = useCallback((next: Workspace) => {
    setWorkspaceState(next)
    setStatus('authenticated')
  }, [])

  const value = useMemo<AuthContextValue>(() => {
    const profile = workspace?.profile ?? null
    const membership = workspace?.membership ?? null
    return {
      status,
      profile,
      business: workspace?.business ?? null,
      membership,
      plan: workspace?.plan ?? null,
      isOwner: membership?.role === 'owner',
      isSuperAdmin: Boolean(profile?.isSuperAdmin),
      isDemo: authService.mode === 'demo',
      error,
      signIn,
      signUp,
      signOut,
      refresh: load,
      setWorkspace,
    }
  }, [workspace, status, error, signIn, signUp, signOut, load, setWorkspace])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

/** Convenience hook for screens that require an onboarded business. */
export function useBusiness() {
  const auth = useAuth()
  if (!auth.business) throw new Error('No business loaded for this workspace.')
  return { ...auth, business: auth.business, plan: auth.plan, membership: auth.membership }
}
