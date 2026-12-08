import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import type { Wedding, BudgetItem, Payment, Guest, Task, ActivityLog } from '../types'

// ---------------------------------------------------------------------------
// Derived shapes for dashboard display
// ---------------------------------------------------------------------------

export interface BudgetSummary {
  estimateTotal: number
  committedTotal: number
  paidTotal: number
  remainingToCommit: number
}

export interface GuestCounts {
  total: number
  confirmed: number
  declined: number
  pending: number
}

export interface DashboardData {
  wedding: Wedding | null
  budget: BudgetSummary
  guests: GuestCounts
  tasks: Task[]
  activity: ActivityLog[]
}

// ---------------------------------------------------------------------------
// Fetch helpers
// ---------------------------------------------------------------------------

async function fetchWeddingForUser(userId: string): Promise<{ weddingId: string; wedding: Wedding } | null> {
  const { data: member, error: memberError } = await supabase
    .from('wedding_members')
    .select('wedding_id')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  if (memberError) throw memberError
  if (!member) return null

  const { data: wedding, error: weddingError } = await supabase
    .from('weddings')
    .select('*')
    .eq('id', member.wedding_id)
    .maybeSingle()

  if (weddingError) throw weddingError
  if (!wedding) return null

  return { weddingId: member.wedding_id, wedding }
}

async function fetchDashboardData(weddingId: string): Promise<DashboardData> {
  const [budgetItemsRes, paymentsRes, guestsRes, tasksRes, activityRes, weddingRes] =
    await Promise.all([
      supabase
        .from('budget_items')
        .select('estimate_cents, committed_cents')
        .eq('wedding_id', weddingId),

      supabase
        .from('payments')
        .select('amount_cents')
        .eq('wedding_id', weddingId)
        .eq('status', 'paid'),

      supabase
        .from('guests')
        .select('id, rsvp')
        .eq('wedding_id', weddingId),

      supabase
        .from('tasks')
        .select('*')
        .eq('wedding_id', weddingId)
        .in('status', ['todo', 'in_progress'])
        .in('priority', ['urgent', 'high'])
        .order('due_at', { ascending: true, nullsFirst: false })
        .limit(5),

      supabase
        .from('activity_log')
        .select('*')
        .eq('wedding_id', weddingId)
        .order('created_at', { ascending: false })
        .limit(5),

      supabase
        .from('weddings')
        .select('*')
        .eq('id', weddingId)
        .maybeSingle(),
    ])

  if (budgetItemsRes.error) throw budgetItemsRes.error
  if (paymentsRes.error) throw paymentsRes.error
  if (guestsRes.error) throw guestsRes.error
  if (tasksRes.error) throw tasksRes.error
  if (weddingRes.error) throw weddingRes.error

  const budgetItems = (budgetItemsRes.data ?? []) as Pick<BudgetItem, 'estimate_cents' | 'committed_cents'>[]
  const payments = (paymentsRes.data ?? []) as Pick<Payment, 'amount_cents'>[]
  const guests = (guestsRes.data ?? []) as Pick<Guest, 'id' | 'rsvp'>[]

  const estimateTotal = budgetItems.reduce((acc, b) => acc + (b.estimate_cents ?? 0), 0)
  const committedTotal = budgetItems.reduce((acc, b) => acc + (b.committed_cents ?? 0), 0)
  const paidTotal = payments.reduce((acc, p) => acc + (p.amount_cents ?? 0), 0)

  const guestCounts: GuestCounts = {
    total: guests.length,
    confirmed: guests.filter((g) => g.rsvp === 'confirmed').length,
    declined: guests.filter((g) => g.rsvp === 'declined').length,
    pending: guests.filter((g) => g.rsvp === 'pending' || g.rsvp === 'maybe').length,
  }

  return {
    wedding: weddingRes.data as Wedding | null,
    budget: {
      estimateTotal,
      committedTotal,
      paidTotal,
      remainingToCommit: Math.max(0, estimateTotal - committedTotal),
    },
    guests: guestCounts,
    tasks: (tasksRes.data ?? []) as Task[],
    activity: activityRes.error ? [] : ((activityRes.data ?? []) as ActivityLog[]),
  }
}

// ---------------------------------------------------------------------------
// Seed tasks for new weddings
// ---------------------------------------------------------------------------

const SEED_TASKS = [
  { title: 'Fixer la date, l\'adresse et le budget maximum', priority: 'urgent' as const, status: 'todo' as const, assignee: 'both' as const },
  { title: 'Confirmer le nombre d\'invités', priority: 'urgent' as const, status: 'todo' as const, assignee: 'both' as const },
  { title: 'Mesurer le jardin et importer les photos', priority: 'high' as const, status: 'todo' as const, assignee: 'matthieu' as const },
  { title: 'Choisir et réserver la tente (stretch ou sailcloth)', priority: 'high' as const, status: 'todo' as const, assignee: 'both' as const },
  { title: 'Obtenir 3 devis traiteur barbecue/brasero', priority: 'high' as const, status: 'todo' as const, assignee: 'both' as const },
]

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useDashboard() {
  const { user } = useAuthStore()
  const qc = useQueryClient()

  // 1. Fetch the wedding linked to the current user
  const weddingQuery = useQuery({
    queryKey: ['wedding', user?.id],
    queryFn: () => fetchWeddingForUser(user!.id),
    enabled: !!user,
  })

  const weddingId = weddingQuery.data?.weddingId ?? null

  // 2. Fetch full dashboard data once weddingId is known
  const dashboardQuery = useQuery({
    queryKey: ['dashboard', weddingId],
    queryFn: () => fetchDashboardData(weddingId!),
    enabled: !!weddingId,
  })

  // 3. Create wedding mutation
  const createWeddingMutation = useMutation({
    mutationFn: async ({
      title,
      eventDate,
    }: {
      title: string
      eventDate: string | null
    }) => {
      if (!user) throw new Error('Non authentifié')

      const { data: wedding, error: weddingError } = await supabase
        .from('weddings')
        .insert({
          title,
          event_date: eventDate,
          settings: {},
          guest_target: 100,
        })
        .select()
        .single()

      if (weddingError) throw weddingError

      const newWeddingId = wedding.id

      // Insert user as admin member
      const { error: memberError } = await supabase.from('wedding_members').insert({
        wedding_id: newWeddingId,
        user_id: user.id,
        role: 'admin',
        display_name: user.user_metadata?.['first_name'] ?? user.email?.split('@')[0] ?? 'Utilisateur',
      })
      if (memberError) throw memberError

      // Seed tasks
      const taskRows = SEED_TASKS.map((t) => ({ ...t, wedding_id: newWeddingId, created_by: user.id }))
      const { error: tasksError } = await supabase.from('tasks').insert(taskRows)
      if (tasksError) console.warn('[useDashboard] seed tasks error:', tasksError)

      return wedding
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wedding', user?.id] })
    },
  })

  // 4. Update wedding mutation
  const updateWeddingMutation = useMutation({
    mutationFn: async ({
      title,
      eventDate,
    }: {
      title?: string
      eventDate?: string | null
    }) => {
      if (!weddingId) throw new Error('Pas de mariage lié')
      const patch: { title?: string; event_date?: string | null } = {}
      if (title !== undefined) patch.title = title
      if (eventDate !== undefined) patch.event_date = eventDate
      const { error } = await supabase.from('weddings').update(patch).eq('id', weddingId)
      if (error) throw error
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wedding', user?.id] })
      qc.invalidateQueries({ queryKey: ['dashboard', weddingId] })
    },
  })

  return {
    // IDs & loading
    weddingId,
    isLoadingWedding: weddingQuery.isLoading,
    weddingError: weddingQuery.error,

    // Full data object
    data: dashboardQuery.data,
    isLoadingDashboard: dashboardQuery.isLoading,
    dashboardError: dashboardQuery.error,

    // Shorthand accessors
    wedding: dashboardQuery.data?.wedding ?? weddingQuery.data?.wedding ?? null,
    budget: dashboardQuery.data?.budget,
    guests: dashboardQuery.data?.guests,
    tasks: dashboardQuery.data?.tasks ?? [],
    activity: dashboardQuery.data?.activity ?? [],

    // Mutations
    createWedding: (title: string, eventDate: string | null) =>
      createWeddingMutation.mutateAsync({ title, eventDate }),
    isCreatingWedding: createWeddingMutation.isPending,
    createWeddingError: createWeddingMutation.error,

    updateWedding: (title?: string, eventDate?: string | null) =>
      updateWeddingMutation.mutateAsync({ title, eventDate }),
    isUpdatingWedding: updateWeddingMutation.isPending,
  }
}
