import { Wallet } from 'lucide-react'
import type { BudgetSummary } from '../../hooks/useDashboard'

interface BudgetSummaryCardProps {
  budget: BudgetSummary | undefined
  isLoading: boolean
}

function formatEur(cents: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

interface KpiProps {
  label: string
  value: string
  accent?: 'olive' | 'terracotta' | 'citron' | 'default'
}

function Kpi({ label, value, accent = 'default' }: KpiProps) {
  const accentClasses: Record<string, string> = {
    olive: 'text-olive',
    terracotta: 'text-terracotta',
    citron: 'text-citron-600',
    default: 'text-olive-800',
  }

  return (
    <div className="bg-ecru/60 rounded-xl p-4">
      <p className="text-xs text-olive-500 mb-1 font-medium uppercase tracking-wide">{label}</p>
      <p className={`font-serif text-xl font-semibold ${accentClasses[accent]}`}>{value}</p>
    </div>
  )
}

function SkeletonKpi() {
  return (
    <div className="bg-ecru/60 rounded-xl p-4 animate-pulse">
      <div className="h-3 w-24 bg-olive-100 rounded mb-2" />
      <div className="h-6 w-20 bg-olive-100 rounded" />
    </div>
  )
}

export function BudgetSummaryCard({ budget, isLoading }: BudgetSummaryCardProps) {
  return (
    <div className="bg-white/70 rounded-2xl border border-olive-100 p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-5">
        <Wallet className="w-5 h-5 text-olive" />
        <h2 className="font-serif text-lg text-olive-800">Budget</h2>
      </div>

      {isLoading || !budget ? (
        <div className="grid grid-cols-2 gap-3">
          <SkeletonKpi />
          <SkeletonKpi />
          <SkeletonKpi />
          <SkeletonKpi />
        </div>
      ) : budget.estimateTotal === 0 && budget.committedTotal === 0 ? (
        <div className="text-center py-4">
          <p className="text-sm text-olive-400">Aucun poste budgétaire pour l'instant.</p>
          <a
            href="#/budget"
            className="mt-2 inline-block text-sm text-terracotta hover:text-terracotta-600 font-medium transition"
          >
            Ajouter des postes →
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Kpi label="Budget estimé" value={formatEur(budget.estimateTotal)} accent="default" />
          <Kpi label="Budget engagé" value={formatEur(budget.committedTotal)} accent="olive" />
          <Kpi label="Payé" value={formatEur(budget.paidTotal)} accent="terracotta" />
          <Kpi
            label="Restant à engager"
            value={formatEur(budget.remainingToCommit)}
            accent={budget.remainingToCommit < 0 ? 'terracotta' : 'citron'}
          />
        </div>
      )}
    </div>
  )
}
