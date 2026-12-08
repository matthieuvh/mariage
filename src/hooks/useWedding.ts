import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { useWeddingStore } from '../stores/weddingStore'
import type { Wedding } from '../types'

const WEDDING_QUERY_KEY = (id: string) => ['wedding', id] as const

async function fetchWedding(weddingId: string): Promise<Wedding> {
  const { data, error } = await supabase
    .from('weddings')
    .select('*')
    .eq('id', weddingId)
    .single()

  if (error) throw error
  return data
}

/**
 * Returns the current wedding, keeping the Zustand store and TanStack Query
 * cache in sync. Also sets up a Supabase Realtime subscription so the data
 * refreshes automatically when another device makes a change.
 */
export function useWedding() {
  const weddingId = useAuthStore((s) => s.weddingId)
  const setWedding = useWeddingStore((s) => s.setWedding)
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: weddingId ? WEDDING_QUERY_KEY(weddingId) : ['wedding', '__none__'],
    queryFn: () => fetchWedding(weddingId!),
    enabled: !!weddingId,
    staleTime: 1000 * 60, // 1 minute — realtime will refresh anyway
  })

  // Keep the Zustand store in sync with the query result
  useEffect(() => {
    if (query.data) {
      setWedding(query.data)
    }
  }, [query.data, setWedding])

  // Realtime subscription
  useEffect(() => {
    if (!weddingId) return

    const channel = supabase
      .channel(`wedding:${weddingId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'weddings',
          filter: `id=eq.${weddingId}`,
        },
        () => {
          // Invalidate so TanStack Query re-fetches
          queryClient.invalidateQueries({
            queryKey: WEDDING_QUERY_KEY(weddingId),
          })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [weddingId, queryClient])

  return {
    wedding: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}
