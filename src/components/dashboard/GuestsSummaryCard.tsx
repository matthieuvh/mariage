import { Users } from 'lucide-react'
import type { GuestCounts } from '../../hooks/useDashboard'

interface GuestsSummaryCardProps {
  guests: GuestCounts | undefined
  isLoading: boolean
}

interface StatusBarProps {
  label: string
  count: number
  total: number
  colorClass: string
  bgClass: string
}

function StatusBar({ label, count, total, colorClass, bgClass }: StatusBarProps) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-olive-600 font-medium">{label}</span>
        <span className="text-xs text-olive-500">
          {count} <span className="text-olive-300">/ {total}</span>
        </span>
      </div>
      <div className={`w-full h-2 rounded-full ${bgClass}`}>
        <div
          className={`h-2 rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function SkeletonRow() {
  return (
    <div className="animate-pulse space-y-1">
      <div className="flex justify-between">
        <div className="h-3 w-20 bg-olive-100 rounded" />
        <div className="h-3 w-10 bg-olive-100 rounded" />
      </div>
      <div className="h-2 w-full bg-olive-100 rounded-full" />
    </div>
  )
}

export function GuestsSummaryCard({ guests, isLoading }: GuestsSummaryCardProps) {
  return (
    <div className="bg-white/70 rounded-2xl border border-olive-100 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-olive" />
          <h2 className="font-serif text-lg text-olive-800">Invités</h2>
        </div>
        {!isLoading && guests && guests.total > 0 && (
          <span className="text-sm font-semibold text-olive-700">
            {guests.total}{' '}
            <span className="text-xs font-normal text-olive-400">au total</span>
          </span>
        )}
      </div>

      {isLoading || !guests ? (
        <div className="space-y-4">
          <SkeletonRow />
          <SkeletonRow />
          <SkeletonRow />
        </div>
      ) : guests.total === 0 ? (
        <div className="text-center py-4">
          <p className="text-sm text-olive-400">Aucun invité pour l'instant.</p>
          <a
            href="#/guests"
            className="mt-2 inline-block text-sm text-terracotta hover:text-terracotta-600 font-medium transition"
          >
            Ajouter des invités →
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          <StatusBar
            label="Confirmés"
            count={guests.confirmed}
            total={guests.total}
            colorClass="bg-olive"
            bgClass="bg-olive-100"
          />
          <StatusBar
            label="En attente"
            count={guests.pending}
            total={guests.total}
            colorClass="bg-citron"
            bgClass="bg-citron-100"
          />
          <StatusBar
            label="Déclinés"
            count={guests.declined}
            total={guests.total}
            colorClass="bg-terracotta"
            bgClass="bg-terracotta-100"
          />

          {/* Summary chips */}
          <div className="flex flex-wrap gap-2 pt-1">
            <Chip count={guests.confirmed} label="confirmés" color="olive" />
            <Chip count={guests.pending} label="en attente" color="citron" />
            <Chip count={guests.declined} label="déclinés" color="terracotta" />
          </div>
        </div>
      )}
    </div>
  )
}

function Chip({
  count,
  label,
  color,
}: {
  count: number
  label: string
  color: 'olive' | 'citron' | 'terracotta'
}) {
  const styles: Record<string, string> = {
    olive: 'bg-olive-100 text-olive-700',
    citron: 'bg-citron-100 text-citron-700',
    terracotta: 'bg-terracotta-100 text-terracotta-700',
  }

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${styles[color]}`}>
      <span className="font-semibold">{count}</span> {label}
    </span>
  )
}
