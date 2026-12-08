import { create } from 'zustand'
import type { User, Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { WeddingMember } from '../types'

interface AuthStore {
  user: User | null
  session: Session | null
  weddingMember: WeddingMember | null
  weddingId: string | null
  loading: boolean
  initialized: boolean

  // Actions
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  setSession: (session: Session | null) => void
  loadWeddingMember: (userId: string) => Promise<void>
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  session: null,
  weddingMember: null,
  weddingId: null,
  loading: false,
  initialized: false,

  setSession: (session) => {
    set({
      session,
      user: session?.user ?? null,
      initialized: true,
    })

    if (session?.user) {
      get().loadWeddingMember(session.user.id)
    } else {
      set({ weddingMember: null, weddingId: null })
    }
  },

  loadWeddingMember: async (userId) => {
    set({ loading: true })
    try {
      const { data, error } = await supabase
        .from('wedding_members')
        .select('*')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle()

      if (error) throw error

      set({
        weddingMember: data,
        weddingId: data?.wedding_id ?? null,
      })
    } catch (err) {
      console.error('[authStore] loadWeddingMember error:', err)
      set({ weddingMember: null, weddingId: null })
    } finally {
      set({ loading: false })
    }
  },

  signIn: async (email, password) => {
    set({ loading: true })
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) throw error
      // setSession is also called by the onAuthStateChange listener (initAuthListener)
      // but we set it here for immediate feedback
      set({
        session: data.session,
        user: data.user,
      })
      if (data.user) {
        await get().loadWeddingMember(data.user.id)
      }
    } finally {
      set({ loading: false })
    }
  },

  signOut: async () => {
    set({ loading: true })
    try {
      await supabase.auth.signOut()
      set({
        user: null,
        session: null,
        weddingMember: null,
        weddingId: null,
      })
    } finally {
      set({ loading: false })
    }
  },
}))

// ─── Bootstrap: listen to Supabase auth state changes ────────────────────────
// Call once from main.tsx so the store stays in sync with the session.
export function initAuthListener(): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    useAuthStore.getState().setSession(session)
  })

  // Hydrate immediately in case the session is already in localStorage
  supabase.auth.getSession().then(({ data: { session } }) => {
    useAuthStore.getState().setSession(session)
  })

  return () => data.subscription.unsubscribe()
}
