// @ts-nocheck — custom mapping from DB guest schema to our Guest type
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Guest, RsvpStatus, AgeGroup } from './guestTypes'

async function getWeddingId(): Promise<string> {
  const { data, error } = await supabase.from('weddings').select('id').limit(1).single()
  if (error) throw error
  return data.id
}

export function useWeddingId() {
  return useQuery<string>({
    queryKey: ['weddingId'],
    queryFn: getWeddingId,
    staleTime: Infinity,
  })
}

export function useGuests(weddingId: string | undefined) {
  return useQuery<Guest[]>({
    queryKey: ['guests', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guests')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('name', { ascending: true })
      if (error) throw error
      return (data ?? []).map((row) => ({
        id: row.id,
        wedding_id: row.wedding_id,
        name: row.name,
        household: row.household,
        age_group: row.age_group as AgeGroup,
        rsvp: row.rsvp as RsvpStatus,
        dietary_notes: row.dietary_notes,
        notes: row.notes,
        created_by: row.created_by,
        created_at: row.created_at,
        updated_at: row.updated_at,
      })) as Guest[]
    },
  })
}

export interface CreateGuestInput {
  wedding_id: string
  name: string
  household?: string | null
  age_group: AgeGroup
  rsvp: RsvpStatus
  dietary_notes?: string | null
  notes?: string | null
}

export function useCreateGuest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateGuestInput) => {
      const { data, error } = await supabase
        .from('guests')
        .insert({
          wedding_id: input.wedding_id,
          name: input.name,
          household: input.household ?? null,
          age_group: input.age_group,
          rsvp: input.rsvp,
          dietary_notes: input.dietary_notes ?? null,
          notes: input.notes ?? null,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['guests', variables.wedding_id] })
    },
  })
}

export function useUpdateGuest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      wedding_id,
      updates,
    }: {
      id: string
      wedding_id: string
      updates: Partial<CreateGuestInput>
    }) => {
      const dbUpdates: Record<string, unknown> = {}
      if (updates.name !== undefined) dbUpdates.name = updates.name
      if (updates.household !== undefined) dbUpdates.household = updates.household
      if (updates.age_group !== undefined) dbUpdates.age_group = updates.age_group
      if (updates.rsvp !== undefined) dbUpdates.rsvp = updates.rsvp
      if (updates.dietary_notes !== undefined) dbUpdates.dietary_notes = updates.dietary_notes
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes

      const { data, error } = await supabase
        .from('guests')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['guests', variables.wedding_id] })
    },
  })
}

export function useDeleteGuest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, wedding_id }: { id: string; wedding_id: string }) => {
      const { error } = await supabase.from('guests').delete().eq('id', id)
      if (error) throw error
      return { id, wedding_id }
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['guests', variables.wedding_id] })
    },
  })
}

export function useBulkUpdateRsvp() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      ids,
      rsvp,
      wedding_id,
    }: {
      ids: string[]
      rsvp: RsvpStatus
      wedding_id: string
    }) => {
      const { error } = await supabase
        .from('guests')
        .update({ rsvp })
        .in('id', ids)
      if (error) throw error
      return { ids, rsvp, wedding_id }
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['guests', variables.wedding_id] })
    },
  })
}

export function useBulkInsertGuests() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      guests,
      wedding_id,
    }: {
      guests: Omit<CreateGuestInput, 'wedding_id'>[]
      wedding_id: string
    }) => {
      const rows = guests.map((g) => ({
        wedding_id,
        name: g.name,
        household: g.household ?? null,
        age_group: g.age_group,
        rsvp: g.rsvp,
        dietary_notes: g.dietary_notes ?? null,
        notes: g.notes ?? null,
      }))
      const { error } = await supabase.from('guests').insert(rows)
      if (error) throw error
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['guests', variables.wedding_id] })
    },
  })
}
