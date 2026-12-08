import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'

/**
 * Subscribes to Supabase Realtime changes on a table and
 * invalidates the given TanStack Query keys on any change.
 */
export function useRealtimeSubscription(
  table: string,
  queryKeys: string[][],
  weddingId: string | null,
) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!weddingId) return

    const channel = supabase
      .channel(`realtime:${table}:${weddingId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter: `wedding_id=eq.${weddingId}`,
        },
        () => {
          queryKeys.forEach((key) => queryClient.invalidateQueries({ queryKey: key }))
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, weddingId, queryClient])
}
