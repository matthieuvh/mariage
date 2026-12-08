import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

type PostgresEvent = 'INSERT' | 'UPDATE' | 'DELETE' | '*'

interface UseRealtimeOptions<T extends Record<string, unknown>> {
  /** Supabase table name */
  table: string
  /** Current wedding ID — subscription is skipped when falsy */
  weddingId: string | null
  /** Called whenever a change arrives */
  onUpdate?: (payload: RealtimePostgresChangesPayload<T>) => void
  /**
   * TanStack Query keys to invalidate on change.
   * If provided, the hook will auto-invalidate without needing onUpdate.
   */
  invalidateKeys?: unknown[][]
  /** Postgres event filter (default: '*') */
  event?: PostgresEvent
}

/**
 * Generic Supabase Realtime hook.
 *
 * Usage:
 * ```ts
 * useRealtimeSubscription({
 *   table: 'tasks',
 *   weddingId,
 *   invalidateKeys: [['tasks', weddingId]],
 * })
 * ```
 */
export function useRealtimeSubscription<T extends Record<string, unknown>>({
  table,
  weddingId,
  onUpdate,
  invalidateKeys,
  event = '*',
}: UseRealtimeOptions<T>): void {
  const queryClient = useQueryClient()
  // Keep stable refs so the effect doesn't re-run on every render
  const onUpdateRef = useRef(onUpdate)
  const invalidateKeysRef = useRef(invalidateKeys)
  onUpdateRef.current = onUpdate
  invalidateKeysRef.current = invalidateKeys

  useEffect(() => {
    if (!weddingId) return

    const channelName = `${table}:${weddingId}`

    const channel = supabase
      .channel(channelName)
      .on<T>(
        'postgres_changes',
        {
          event,
          schema: 'public',
          table,
          filter: `wedding_id=eq.${weddingId}`,
        },
        (payload) => {
          onUpdateRef.current?.(payload)

          if (invalidateKeysRef.current) {
            for (const key of invalidateKeysRef.current) {
              queryClient.invalidateQueries({ queryKey: key })
            }
          }
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [table, weddingId, event, queryClient])
}
