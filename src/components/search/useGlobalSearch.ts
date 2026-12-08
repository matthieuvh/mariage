// @ts-nocheck
import { useState, useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useWeddingId } from '../../hooks/useWeddingId'

export type EntityType = 'tasks' | 'budget_items' | 'vendors' | 'shopping_items' | 'documents' | 'guests'

export interface SearchResult {
  id: string
  entityType: EntityType
  title: string
  subtitle?: string
  path: string
  highlight?: string
}

const RECENT_KEY = 'mariage_recent_searches'

export function useRecentSearches() {
  const [recents, setRecents] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') } catch { return [] }
  })

  const addRecent = (q: string) => {
    const trimmed = q.trim()
    if (!trimmed) return
    setRecents(prev => {
      const updated = [trimmed, ...prev.filter(r => r !== trimmed)].slice(0, 8)
      localStorage.setItem(RECENT_KEY, JSON.stringify(updated))
      return updated
    })
  }

  const clearRecents = () => {
    localStorage.removeItem(RECENT_KEY)
    setRecents([])
  }

  return { recents, addRecent, clearRecents }
}

export function useGlobalSearch(query: string, enabledTypes: EntityType[]) {
  const weddingId = useWeddingId()
  const q = query.trim()

  return useQuery({
    queryKey: ['global_search', weddingId, q, enabledTypes],
    enabled: !!weddingId && q.length >= 2,
    staleTime: 1000 * 10,
    queryFn: async () => {
      const results: SearchResult[] = []
      const like = `%${q}%`

      await Promise.allSettled([
        // Tasks
        (async () => {
          if (!enabledTypes.includes('tasks')) return
          const { data } = await supabase
            .from('tasks')
            .select('id, title, description, status')
            .eq('wedding_id', weddingId!)
            .or(`title.ilike.${like},description.ilike.${like}`)
            .limit(10)
          data?.forEach(r => results.push({
            id: r.id,
            entityType: 'tasks',
            title: r.title,
            subtitle: r.status,
            path: '/planning',
            highlight: r.description ?? undefined,
          }))
        })(),

        // Budget items
        (async () => {
          if (!enabledTypes.includes('budget_items')) return
          const { data } = await supabase
            .from('budget_items')
            .select('id, name, notes, category')
            .eq('wedding_id', weddingId!)
            .or(`name.ilike.${like},notes.ilike.${like}`)
            .limit(10)
          data?.forEach(r => results.push({
            id: r.id,
            entityType: 'budget_items',
            title: r.name,
            subtitle: r.category,
            path: '/budget',
            highlight: r.notes ?? undefined,
          }))
        })(),

        // Vendors
        (async () => {
          if (!enabledTypes.includes('vendors')) return
          const { data } = await supabase
            .from('vendors')
            .select('id, name, notes, contact_name, category')
            .eq('wedding_id', weddingId!)
            .or(`name.ilike.${like},notes.ilike.${like},contact_name.ilike.${like}`)
            .limit(10)
          data?.forEach(r => results.push({
            id: r.id,
            entityType: 'vendors',
            title: r.name,
            subtitle: r.contact_name ?? r.category,
            path: '/prestataires',
            highlight: r.notes ?? undefined,
          }))
        })(),

        // Shopping items
        (async () => {
          if (!enabledTypes.includes('shopping_items')) return
          const { data } = await supabase
            .from('shopping_items')
            .select('id, name, notes, category')
            .eq('wedding_id', weddingId!)
            .or(`name.ilike.${like},notes.ilike.${like}`)
            .limit(10)
          data?.forEach(r => results.push({
            id: r.id,
            entityType: 'shopping_items',
            title: r.name,
            subtitle: r.category,
            path: '/achats',
            highlight: r.notes ?? undefined,
          }))
        })(),

        // Documents
        (async () => {
          if (!enabledTypes.includes('documents')) return
          const { data } = await supabase
            .from('documents')
            .select('id, name, notes, category')
            .eq('wedding_id', weddingId!)
            .or(`name.ilike.${like},notes.ilike.${like}`)
            .limit(10)
          data?.forEach(r => results.push({
            id: r.id,
            entityType: 'documents',
            title: r.name,
            subtitle: r.category,
            path: '/planning',
            highlight: r.notes ?? undefined,
          }))
        })(),

        // Guests (name + group only, no dietary notes)
        (async () => {
          if (!enabledTypes.includes('guests')) return
          const { data } = await supabase
            .from('guests')
            .select('id, name, household, rsvp')
            .eq('wedding_id', weddingId!)
            .or(`name.ilike.${like},household.ilike.${like}`)
            .limit(10)
          data?.forEach(r => results.push({
            id: r.id,
            entityType: 'guests',
            title: r.name,
            subtitle: r.household ?? r.rsvp,
            path: '/invites',
          }))
        })(),
      ])

      return results
    },
  })
}
