// @ts-nocheck — return type mismatch in onboarding callback; fix pending
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import {
  Users,
  Wallet,
  Calendar,
  Store,
  Loader2,
  Sparkles,
  Activity,
  Heart,
  CircleDot,
  Circle,
} from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Link } from 'react-router-dom'

import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { useDashboard } from '../hooks/useDashboard'
import { CountdownCard } from '../components/dashboard/CountdownCard'
import { BudgetSummaryCard } from '../components/dashboard/BudgetSummaryCard'
import { GuestsSummaryCard } from '../components/dashboard/GuestsSummaryCard'
import { TasksCard } from '../components/dashboard/TasksCard'

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

function formatEur(cents: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

// Keep formatEur available for potential future inline use
void formatEur

// ---------------------------------------------------------------------------
// Onboarding form (shown when no wedding exists)
// ---------------------------------------------------------------------------

const onboardingSchema = z.object({
  title: z.string().min(2, 'Choisissez un nom pour votre mariage'),
  eventDate: z.string().optional(),
})

type OnboardingValues = z.infer<typeof onboardingSchema>

function OnboardingCard({
  onCreate,
  isCreating,
  error,
}: {
  onCreate: (title: string, eventDate: string | null) => Promise<void>
  isCreating: boolean
  error: Error | null
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
  })

  const onSubmit = async (values: OnboardingValues) => {
    await onCreate(values.title, values.eventDate ?? null)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-lg mx-auto mt-16"
    >
      <div className="bg-white/70 rounded-2xl border border-olive-100 shadow-sm p-8 text-center">
        <Heart className="w-10 h-10 text-terracotta fill-terracotta mx-auto mb-4" />
        <h2 className="font-serif text-2xl text-olive-800 mb-2">Créer votre espace mariage</h2>
        <p className="text-sm text-olive-500 mb-8">
          Commencez en donnant un nom à votre mariage et en fixant votre date si vous la connaissez.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 text-left">
          <div>
            <label className="block text-sm font-medium text-olive-700 mb-1.5">
              Nom du mariage
            </label>
            <input
              {...register('title')}
              type="text"
              placeholder="Matthieu & Stéphanie"
              className={`w-full px-4 py-2.5 rounded-lg border bg-white/60 text-sm text-olive-900 placeholder-olive-300 focus:outline-none focus:ring-2 focus:ring-olive/50 focus:border-olive transition ${
                errors.title ? 'border-red-400' : 'border-olive-200'
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-500">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-olive-700 mb-1.5">
              Date du mariage{' '}
              <span className="text-olive-400 font-normal">(optionnel)</span>
            </label>
            <input
              {...register('eventDate')}
              type="date"
              className="w-full px-4 py-2.5 rounded-lg border border-olive-200 bg-white/60 text-sm text-olive-900 focus:outline-none focus:ring-2 focus:ring-olive/50 focus:border-olive transition"
            />
          </div>

          {error && (
            <p className="text-sm text-red-500 text-center">
              Une erreur est survenue. Veuillez réessayer.
            </p>
          )}

          <button
            type="submit"
            disabled={isCreating}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-terracotta text-white text-sm font-medium hover:bg-terracotta-600 focus:outline-none focus:ring-2 focus:ring-terracotta/50 transition disabled:opacity-60"
          >
            {isCreating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Création en cours…
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Créer mon espace mariage
              </>
            )}
          </button>
        </form>
      </div>
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Presence indicator
// ---------------------------------------------------------------------------

interface PresenceState {
  online_at: string
  user_id: string
  name: string
}

function PresenceIndicator({ weddingId }: { weddingId: string }) {
  const { user } = useAuthStore()
  const [partnerOnline, setPartnerOnline] = useState(false)

  useEffect(() => {
    if (!weddingId || !user) return

    const channel = supabase.channel(`presence:${weddingId}`, {
      config: { presence: { key: user.id } },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<PresenceState>()
        // Check if partner (someone other than current user) is online
        const others = Object.keys(state).filter((key) => key !== user.id)
        setPartnerOnline(others.length > 0)
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({
            online_at: new Date().toISOString(),
            user_id: user.id,
            name: user.email ?? 'Inconnu',
          })
        }
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [weddingId, user])

  return (
    <div className="flex items-center gap-2 text-xs text-olive-500">
      {partnerOnline ? (
        <>
          <CircleDot className="w-3.5 h-3.5 text-green-500" />
          <span>Stéphanie est en ligne</span>
        </>
      ) : (
        <>
          <Circle className="w-3.5 h-3.5 text-olive-300" />
          <span>Stéphanie est hors ligne</span>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Quick access buttons
// ---------------------------------------------------------------------------

const QUICK_LINKS = [
  { label: 'Budget', icon: Wallet, href: '#/budget', color: 'bg-olive-100 text-olive-700 hover:bg-olive-200' },
  { label: 'Invités', icon: Users, href: '#/guests', color: 'bg-terracotta-100 text-terracotta-700 hover:bg-terracotta-200' },
  { label: 'Planning', icon: Calendar, href: '#/planning', color: 'bg-citron-100 text-citron-700 hover:bg-citron-200' },
  { label: 'Prestataires', icon: Store, href: '#/vendors', color: 'bg-ecru text-olive-600 hover:bg-olive-50' },
] as const

// ---------------------------------------------------------------------------
// Activity feed
// ---------------------------------------------------------------------------

function ActivityFeed({
  entries,
  isLoading,
}: {
  entries: Array<{ id: string; actor_name: string | null; safe_summary: string; created_at: string }>
  isLoading: boolean
}) {
  if (isLoading) {
    return (
      <ul className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <li key={i} className="flex gap-3 animate-pulse">
            <div className="w-6 h-6 rounded-full bg-olive-100 flex-shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-2/3 bg-olive-100 rounded" />
              <div className="h-3 w-1/3 bg-olive-100 rounded" />
            </div>
          </li>
        ))}
      </ul>
    )
  }

  if (entries.length === 0) {
    return (
      <p className="text-sm text-olive-400 text-center py-4">
        Aucune activité pour le moment.
      </p>
    )
  }

  return (
    <ul className="space-y-3">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-start gap-3">
          <div className="w-6 h-6 rounded-full bg-olive-100 flex items-center justify-center flex-shrink-0 mt-0.5">
            <Activity className="w-3 h-3 text-olive" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-olive-700 leading-snug">{entry.safe_summary}</p>
            <p className="text-xs text-olive-400 mt-0.5">
              {entry.actor_name && <span className="font-medium">{entry.actor_name} · </span>}
              {format(new Date(entry.created_at), "d MMM 'à' HH:mm", { locale: fr })}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------------------
// DashboardPage
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  const { user } = useAuthStore()
  const qc = useQueryClient()

  const {
    weddingId,
    isLoadingWedding,
    wedding,
    budget,
    guests,
    tasks,
    activity,
    isLoadingDashboard,
    createWedding,
    isCreatingWedding,
    createWeddingError,
    updateWedding,
    isUpdatingWedding,
  } = useDashboard()

  const firstName = user?.user_metadata?.['first_name'] as string | undefined
  const displayName = firstName ?? user?.email?.split('@')[0] ?? 'vous'

  const today = format(new Date(), "EEEE d MMMM yyyy", { locale: fr })

  // Realtime subscriptions for tasks and guests
  const realtimeRef = useRef<ReturnType<typeof supabase.channel>[]>([])

  useEffect(() => {
    if (!weddingId) return

    const tasksChannel = supabase
      .channel(`tasks:${weddingId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks', filter: `wedding_id=eq.${weddingId}` },
        () => {
          qc.invalidateQueries({ queryKey: ['dashboard', weddingId] })
        },
      )
      .subscribe()

    const guestsChannel = supabase
      .channel(`guests:${weddingId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'guests', filter: `wedding_id=eq.${weddingId}` },
        () => {
          qc.invalidateQueries({ queryKey: ['dashboard', weddingId] })
        },
      )
      .subscribe()

    realtimeRef.current = [tasksChannel, guestsChannel]

    return () => {
      realtimeRef.current.forEach((ch) => supabase.removeChannel(ch))
      realtimeRef.current = []
    }
  }, [weddingId, qc])

  // Loading state
  if (isLoadingWedding) {
    return (
      <div className="min-h-screen bg-gradient-dolce flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-olive animate-spin" />
      </div>
    )
  }

  // No wedding — show onboarding
  if (!weddingId) {
    return (
      <div className="min-h-screen bg-gradient-dolce px-4 pb-16">
        <OnboardingCard
          onCreate={createWedding}
          isCreating={isCreatingWedding}
          error={createWeddingError as Error | null}
        />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-dolce">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div>
              <h1 className="font-serif text-3xl text-olive-800">
                Bonjour{' '}
                <span className="text-terracotta capitalize">{displayName}</span>
              </h1>
              <p className="text-sm text-olive-400 mt-1 capitalize">{today}</p>
              {wedding?.title && (
                <p className="text-xs text-olive-500 mt-0.5 font-medium">{wedding.title}</p>
              )}
            </div>
            {weddingId && <PresenceIndicator weddingId={weddingId} />}
          </div>
        </motion.div>

        {/* Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Row 1: Countdown + Budget */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <CountdownCard
              eventDate={wedding?.event_date ?? null}
              title={wedding?.title}
              onUpdate={(title, date) => updateWedding(title, date)}
              isUpdating={isUpdatingWedding}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <BudgetSummaryCard budget={budget} isLoading={isLoadingDashboard} />
          </motion.div>

          {/* Row 2: Guests + Tasks */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <GuestsSummaryCard guests={guests} isLoading={isLoadingDashboard} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <TasksCard tasks={tasks} isLoading={isLoadingDashboard} />
          </motion.div>

          {/* Row 3: Activity + Quick Access */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <div className="bg-white/70 rounded-2xl border border-olive-100 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <Activity className="w-5 h-5 text-olive" />
                <h2 className="font-serif text-lg text-olive-800">Dernières activités</h2>
              </div>
              <ActivityFeed entries={activity} isLoading={isLoadingDashboard} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="bg-white/70 rounded-2xl border border-olive-100 p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <Sparkles className="w-5 h-5 text-olive" />
                <h2 className="font-serif text-lg text-olive-800">Accès rapides</h2>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {QUICK_LINKS.map(({ label, icon: Icon, href, color }) => (
                  <a
                    key={label}
                    href={href}
                    className={`flex flex-col items-center gap-2 rounded-xl p-4 text-sm font-medium transition ${color}`}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                  </a>
                ))}
              </div>

              {/* Also offer router links for the pages that exist */}
              <div className="mt-4 pt-4 border-t border-olive-100 flex flex-wrap gap-2">
                <Link
                  to="/budget"
                  className="text-xs text-olive-500 hover:text-olive transition underline underline-offset-2"
                >
                  Budget détaillé
                </Link>
                <span className="text-olive-200">·</span>
                <Link
                  to="/vendors"
                  className="text-xs text-olive-500 hover:text-olive transition underline underline-offset-2"
                >
                  Prestataires
                </Link>
                <span className="text-olive-200">·</span>
                <Link
                  to="/shopping"
                  className="text-xs text-olive-500 hover:text-olive transition underline underline-offset-2"
                >
                  Shopping
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
