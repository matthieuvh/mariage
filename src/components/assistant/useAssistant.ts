// @ts-nocheck
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useWeddingId } from '../../hooks/useWeddingId'
import type { ChatThreadRow } from './ThreadSidebar'
import type { ChatMessageRow } from './MessageBubble'

export const assistantKeys = {
  threads: (weddingId: string) => ['chat_threads', weddingId] as const,
  messages: (threadId: string) => ['chat_messages', threadId] as const,
}

// ─── Threads ──────────────────────────────────────────────────────────────────

export function useChatThreads() {
  const weddingId = useWeddingId()
  return useQuery({
    queryKey: weddingId ? assistantKeys.threads(weddingId) : ['threads_noop'],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chat_threads')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as ChatThreadRow[]
    },
  })
}

export function useCreateThread() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (title: string) => {
      const { data, error } = await supabase
        .from('chat_threads')
        .insert({ wedding_id: weddingId!, title })
        .select()
        .single()
      if (error) throw error
      return data as ChatThreadRow
    },
    onSuccess: () => {
      if (weddingId) qc.invalidateQueries({ queryKey: assistantKeys.threads(weddingId) })
    },
  })
}

// ─── Messages ─────────────────────────────────────────────────────────────────

export function useChatMessages(threadId: string | null) {
  return useQuery({
    queryKey: threadId ? assistantKeys.messages(threadId) : ['messages_noop'],
    enabled: !!threadId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('thread_id', threadId!)
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as ChatMessageRow[]
    },
  })
}

export function useInsertMessage() {
  const weddingId = useWeddingId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: {
      thread_id: string
      role: 'user' | 'assistant'
      content: string
      metadata?: unknown
    }) => {
      const { data, error } = await supabase
        .from('chat_messages')
        .insert({ wedding_id: weddingId!, ...payload })
        .select()
        .single()
      if (error) throw error
      return data as ChatMessageRow
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: assistantKeys.messages(variables.thread_id) })
      if (weddingId) qc.invalidateQueries({ queryKey: assistantKeys.threads(weddingId) })
    },
  })
}
