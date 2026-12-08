import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'

/** Fetches the first wedding the authenticated user belongs to. */
export function useWeddingId(): string | null {
  const { data } = useQuery({
    queryKey: ['wedding-id'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('wedding_members')
        .select('wedding_id')
        .limit(1)
        .single()
      if (error) throw error
      return data.wedding_id
    },
    staleTime: Infinity,
  })
  return data ?? null
}
