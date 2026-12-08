import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import type { Wedding, WeddingUpdate } from '../types'

interface WeddingStore {
  wedding: Wedding | null
  loading: boolean
  error: string | null

  // Actions
  setWedding: (wedding: Wedding | null) => void
  loadWedding: (weddingId: string) => Promise<void>
  updateWedding: (weddingId: string, updates: WeddingUpdate) => Promise<void>
  reset: () => void
}

export const useWeddingStore = create<WeddingStore>((set) => ({
  wedding: null,
  loading: false,
  error: null,

  setWedding: (wedding) => set({ wedding, error: null }),

  loadWedding: async (weddingId) => {
    set({ loading: true, error: null })
    try {
      const { data, error } = await supabase
        .from('weddings')
        .select('*')
        .eq('id', weddingId)
        .single()

      if (error) throw error
      set({ wedding: data })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue'
      console.error('[weddingStore] loadWedding error:', err)
      set({ error: message, wedding: null })
    } finally {
      set({ loading: false })
    }
  },

  updateWedding: async (weddingId, updates) => {
    set({ loading: true, error: null })
    try {
      const { data, error } = await supabase
        .from('weddings')
        .update(updates)
        .eq('id', weddingId)
        .select()
        .single()

      if (error) throw error
      set({ wedding: data })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue'
      console.error('[weddingStore] updateWedding error:', err)
      set({ error: message })
      throw err
    } finally {
      set({ loading: false })
    }
  },

  reset: () => set({ wedding: null, loading: false, error: null }),
}))
