// @ts-nocheck
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useWeddingId } from '../../hooks/useWeddingId'

// ─── Live DB types ────────────────────────────────────────────────────────────

export interface SeatingTableRow {
  id: string
  wedding_id: string
  name: string
  capacity: number
  position_x: number
  position_y: number
  orientation: 'horizontal' | 'vertical'
  created_at: string
  updated_at: string
  // The DB may also have sort_order depending on migration
  sort_order?: number
}

export interface SeatingAssignmentRow {
  id: string
  wedding_id: string
  guest_id: string
  table_id: string
  seat_number?: number | null
  created_at: string
}

export interface GuestSlim {
  id: string
  name: string
  household: string | null
  rsvp: string
}

// ─── Query keys ──────────────────────────────────────────────────────────────

export const seatingKeys = {
  tables: (weddingId: string) => ['seating_tables', weddingId] as const,
  assignments: (weddingId: string) => ['seating_assignments', weddingId] as const,
  guests: (weddingId: string) => ['guests_seating', weddingId] as const,
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useSeatingTables() {
  const weddingId = useWeddingId()
  return useQuery({
    queryKey: weddingId ? seatingKeys.tables(weddingId) : ['seating_tables_noop'],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('seating_tables')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as SeatingTableRow[]
    },
  })
}

export function useSeatingAssignments() {
  const weddingId = useWeddingId()
  return useQuery({
    queryKey: weddingId ? seatingKeys.assignments(weddingId) : ['seating_assignments_noop'],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('seating_assignments')
        .select('*')
        .eq('wedding_id', weddingId!)
      if (error) throw error
      return (data ?? []) as SeatingAssignmentRow[]
    },
  })
}

export function useSeatingGuests() {
  const weddingId = useWeddingId()
  return useQuery({
    queryKey: weddingId ? seatingKeys.guests(weddingId) : ['guests_seating_noop'],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guests')
        .select('id, name, household, rsvp')
        .eq('wedding_id', weddingId!)
        .order('name', { ascending: true })
      if (error) throw error
      return (data ?? []) as GuestSlim[]
    },
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useCreateTable() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { name: string; capacity: number; orientation: 'horizontal' | 'vertical' }) => {
      const { data, error } = await supabase
        .from('seating_tables')
        .insert({ wedding_id: weddingId!, ...payload })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      if (weddingId) qc.invalidateQueries({ queryKey: seatingKeys.tables(weddingId) })
    },
  })
}

export function useUpdateTable() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...payload }: { id: string; name: string; capacity: number; orientation: 'horizontal' | 'vertical' }) => {
      const { data, error } = await supabase
        .from('seating_tables')
        .update(payload)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      if (weddingId) qc.invalidateQueries({ queryKey: seatingKeys.tables(weddingId) })
    },
  })
}

export function useDeleteTable() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (tableId: string) => {
      await supabase.from('seating_assignments').delete().eq('table_id', tableId)
      const { error } = await supabase.from('seating_tables').delete().eq('id', tableId)
      if (error) throw error
    },
    onSuccess: () => {
      if (weddingId) {
        qc.invalidateQueries({ queryKey: seatingKeys.tables(weddingId) })
        qc.invalidateQueries({ queryKey: seatingKeys.assignments(weddingId) })
      }
    },
  })
}

export function useAssignGuest() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ guestId, tableId }: { guestId: string; tableId: string }) => {
      const { data, error } = await supabase
        .from('seating_assignments')
        .insert({ wedding_id: weddingId!, guest_id: guestId, table_id: tableId })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      if (weddingId) qc.invalidateQueries({ queryKey: seatingKeys.assignments(weddingId) })
    },
  })
}

export function useUnassignGuest() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (guestId: string) => {
      const { error } = await supabase
        .from('seating_assignments')
        .delete()
        .eq('guest_id', guestId)
        .eq('wedding_id', weddingId!)
      if (error) throw error
    },
    onSuccess: () => {
      if (weddingId) qc.invalidateQueries({ queryKey: seatingKeys.assignments(weddingId) })
    },
  })
}
