// @ts-nocheck — Supabase join type inference; ShoppingItem maps from shopping_items + vendors join
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { ShoppingItem, ShoppingCategory, Vendor, BudgetItem } from './shoppingTypes'
import type { ShoppingKind, ShoppingStatus, Assignee } from '../../types/index'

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

export function useShoppingItems(weddingId: string | undefined) {
  return useQuery<ShoppingItem[]>({
    queryKey: ['shopping_items', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('shopping_items')
        .select('*, vendors(id, name, website)')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: false })
      if (error) throw error

      return (data ?? []).map((row) => ({
        id: row.id,
        wedding_id: row.wedding_id,
        label: row.label,
        kind: row.kind as ShoppingKind,
        category: (row.category as ShoppingCategory) || 'autre',
        quantity: row.quantity ?? 1,
        unit_price_cents: row.unit_price_cents ?? 0,
        url: row.url,
        vendor_id: row.vendor_id,
        vendor_name: row.vendors?.name ?? null,
        budget_item_id: row.budget_item_id,
        assignee: row.assignee as Assignee | null,
        status: row.status as ShoppingStatus,
        notes: row.notes,
        created_at: row.created_at,
        updated_at: row.updated_at,
      })) as ShoppingItem[]
    },
  })
}

interface CreateShoppingInput {
  wedding_id: string
  label: string
  kind: ShoppingKind
  category: ShoppingCategory
  quantity: number
  unit_price_cents: number
  url?: string | null
  vendor_id?: string | null
  budget_item_id?: string | null
  assignee?: Assignee | null
  status: ShoppingStatus
  notes?: string | null
}

export function useCreateShoppingItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateShoppingInput) => {
      const { data, error } = await supabase
        .from('shopping_items')
        .insert({
          wedding_id: input.wedding_id,
          label: input.label,
          kind: input.kind,
          category: input.category,
          quantity: input.quantity,
          unit_price_cents: input.unit_price_cents,
          url: input.url ?? null,
          vendor_id: input.vendor_id ?? null,
          budget_item_id: input.budget_item_id ?? null,
          assignee: input.assignee ?? null,
          status: input.status,
          notes: input.notes ?? null,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['shopping_items', variables.wedding_id] })
    },
  })
}

interface UpdateShoppingInput {
  id: string
  wedding_id: string
  updates: Partial<CreateShoppingInput>
}

export function useUpdateShoppingItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, updates }: UpdateShoppingInput) => {
      const dbUpdates: Record<string, unknown> = {}
      if (updates.label !== undefined) dbUpdates.label = updates.label
      if (updates.kind !== undefined) dbUpdates.kind = updates.kind
      if (updates.category !== undefined) dbUpdates.category = updates.category
      if (updates.quantity !== undefined) dbUpdates.quantity = updates.quantity
      if (updates.unit_price_cents !== undefined) dbUpdates.unit_price_cents = updates.unit_price_cents
      if (updates.url !== undefined) dbUpdates.url = updates.url
      if (updates.vendor_id !== undefined) dbUpdates.vendor_id = updates.vendor_id
      if (updates.budget_item_id !== undefined) dbUpdates.budget_item_id = updates.budget_item_id
      if (updates.assignee !== undefined) dbUpdates.assignee = updates.assignee
      if (updates.status !== undefined) dbUpdates.status = updates.status
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes

      const { data, error } = await supabase.from('shopping_items').update(dbUpdates).eq('id', id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['shopping_items', variables.wedding_id] })
    },
  })
}

export function useDeleteShoppingItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, wedding_id }: { id: string; wedding_id: string }) => {
      const { error } = await supabase.from('shopping_items').delete().eq('id', id)
      if (error) throw error
      return { id, wedding_id }
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['shopping_items', variables.wedding_id] })
    },
  })
}

export function useVendors(weddingId: string | undefined) {
  return useQuery<Vendor[]>({
    queryKey: ['vendors_list', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors')
        .select('id, name, website')
        .eq('wedding_id', weddingId!)
        .order('name')
      if (error) throw error
      return (data ?? []) as Vendor[]
    },
  })
}

export function useBudgetItems(weddingId: string | undefined) {
  return useQuery<BudgetItem[]>({
    queryKey: ['budget_items_list', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_items')
        .select('id, label, category')
        .eq('wedding_id', weddingId!)
        .order('label')
      if (error) throw error
      return (data ?? []) as BudgetItem[]
    },
  })
}
