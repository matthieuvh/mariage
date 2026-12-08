// @ts-nocheck
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useWeddingId } from '../../hooks/useWeddingId'
import type { InspirationRow } from './InspirationCard'

export const inspirationKeys = {
  all: (weddingId: string) => ['inspirations', weddingId] as const,
}

export type InspirationCategoryFilter =
  | 'all'
  | 'tente'
  | 'decoration'
  | 'table'
  | 'eclairage'
  | 'tenues'
  | 'traiteur'
  | 'fleurs'
  | 'lieu'
  | 'photographie'
  | 'coiffure_maquillage'
  | 'gateau'
  | 'autre'

export function useInspirations(category?: InspirationCategoryFilter) {
  const weddingId = useWeddingId()
  return useQuery({
    queryKey: weddingId ? [...inspirationKeys.all(weddingId), category] : ['inspirations_noop'],
    enabled: !!weddingId,
    queryFn: async () => {
      let q = supabase
        .from('inspirations')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: false })
      if (category && category !== 'all') {
        q = q.eq('category', category)
      }
      const { data, error } = await q
      if (error) throw error
      return (data ?? []) as InspirationRow[]
    },
  })
}

export function useToggleFavorite() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, is_favorite }: { id: string; is_favorite: boolean }) => {
      const { error } = await supabase
        .from('inspirations')
        .update({ is_favorite })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      if (weddingId) qc.invalidateQueries({ queryKey: inspirationKeys.all(weddingId) })
    },
  })
}

export function useDeleteInspiration() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, storagePath }: { id: string; storagePath?: string }) => {
      if (storagePath) {
        await supabase.storage.from('inspirations').remove([storagePath])
      }
      const { error } = await supabase.from('inspirations').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      if (weddingId) qc.invalidateQueries({ queryKey: inspirationKeys.all(weddingId) })
    },
  })
}

export function useCreateInspiration() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      title?: string
      category: string
      notes?: string
      url: string
    }) => {
      const { data, error } = await supabase
        .from('inspirations')
        .insert({ wedding_id: weddingId!, ...payload })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      if (weddingId) qc.invalidateQueries({ queryKey: inspirationKeys.all(weddingId) })
    },
  })
}

/** Upload a file to Supabase Storage and return the signed URL + path */
export async function uploadInspirationFile(
  weddingId: string,
  file: File
): Promise<{ url: string; path: string }> {
  const ext = file.name.split('.').pop() ?? 'jpg'
  const uuid = crypto.randomUUID()
  const path = `${weddingId}/${uuid}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('inspirations')
    .upload(path, file, { contentType: file.type })
  if (uploadError) throw uploadError

  const { data: signedData, error: signedError } = await supabase.storage
    .from('inspirations')
    .createSignedUrl(path, 60 * 60 * 24 * 7) // 7 days
  if (signedError) throw signedError

  return { url: signedData.signedUrl, path }
}
