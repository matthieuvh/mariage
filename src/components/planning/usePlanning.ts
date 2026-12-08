import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Task, Comment, ScheduleEvent } from './planningTypes'
import type { Assignee, TaskPriority, TaskStatus } from '../../types/index'

// ─── Wedding ID helper ────────────────────────────────────────────────────────
// We fetch the first wedding for the authenticated user
async function getWeddingId(): Promise<string> {
  const { data, error } = await supabase
    .from('weddings')
    .select('id')
    .limit(1)
    .single()
  if (error) throw error
  return data.id
}

// ─── Tasks ────────────────────────────────────────────────────────────────────
export function useTasks(weddingId: string | undefined) {
  return useQuery<Task[]>({
    queryKey: ['tasks', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as Task[]
    },
  })
}

export function useWeddingId() {
  return useQuery<string>({
    queryKey: ['weddingId'],
    queryFn: getWeddingId,
    staleTime: Infinity,
  })
}

interface CreateTaskInput {
  title: string
  description?: string
  priority: TaskPriority
  assignee?: Assignee | null
  due_at?: string | null
  parent_id?: string | null
  wedding_id: string
}

export function useCreateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateTaskInput) => {
      const payload = {
        wedding_id: input.wedding_id,
        title: input.title,
        description: input.description ?? null,
        priority: input.priority,
        assignee: input.assignee ?? null,
        due_at: input.due_at ?? null,
        status: 'todo' as TaskStatus,
        parent_id: input.parent_id ?? null,
      }
      const { data, error } = await supabase.from('tasks').insert(payload).select().single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['tasks', variables.wedding_id] })
    },
  })
}

interface UpdateTaskInput {
  id: string
  wedding_id: string
  updates: Partial<{
    title: string
    description: string | null
    status: TaskStatus
    priority: TaskPriority
    assignee: Assignee | null
    due_at: string | null
  }>
}

export function useUpdateTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, updates }: UpdateTaskInput) => {
      const { data, error } = await supabase.from('tasks').update(updates).eq('id', id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['tasks', variables.wedding_id] })
    },
  })
}

export function useDeleteTask() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, wedding_id }: { id: string; wedding_id: string }) => {
      const { error } = await supabase.from('tasks').delete().eq('id', id)
      if (error) throw error
      return { id, wedding_id }
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['tasks', variables.wedding_id] })
    },
  })
}

// ─── Comments ─────────────────────────────────────────────────────────────────
export function useComments(weddingId: string | undefined, taskId: string) {
  return useQuery<Comment[]>({
    queryKey: ['comments', weddingId, 'task', taskId],
    enabled: !!weddingId && !!taskId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('wedding_id', weddingId!)
        .eq('entity_type', 'task')
        .eq('entity_id', taskId)
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as unknown as Comment[]
    },
  })
}

export function useCreateComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: {
      wedding_id: string
      entity_id: string
      author: Assignee
      body: string
    }) => {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          wedding_id: input.wedding_id,
          entity_type: 'task',
          entity_id: input.entity_id,
          author_id: input.author,
          body: input.body,
        })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['comments', variables.wedding_id, 'task', variables.entity_id] })
    },
  })
}

// ─── Schedule Events ──────────────────────────────────────────────────────────
export function useScheduleEvents(weddingId: string | undefined) {
  return useQuery<ScheduleEvent[]>({
    queryKey: ['schedule', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('event_schedule')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as unknown as ScheduleEvent[]
    },
  })
}

interface CreateScheduleEventInput {
  wedding_id: string
  title: string
  start_at: string
  end_at?: string | null
  notes?: string | null
}

export function useCreateScheduleEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateScheduleEventInput) => {
      const { data, error } = await supabase
        .from('event_schedule')
        .insert(input)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['schedule', variables.wedding_id] })
    },
  })
}

export function useUpdateScheduleEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      wedding_id: _wedding_id,
      updates,
    }: {
      id: string
      wedding_id: string
      updates: Partial<CreateScheduleEventInput>
    }) => {
      const { data, error } = await supabase.from('event_schedule').update(updates).eq('id', id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['schedule', variables.wedding_id] })
    },
  })
}

export function useDeleteScheduleEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, wedding_id }: { id: string; wedding_id: string }) => {
      const { error } = await supabase.from('event_schedule').delete().eq('id', id)
      if (error) throw error
      return { id, wedding_id }
    },
    onSuccess: (_d, variables) => {
      qc.invalidateQueries({ queryKey: ['schedule', variables.wedding_id] })
    },
  })
}
