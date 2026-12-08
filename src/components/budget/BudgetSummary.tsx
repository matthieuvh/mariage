import { AlertTriangle, Pencil } from 'lucide-react'
import type { Database } from '../../types/database'

type BudgetItem = Database['public']['Tables']['budget_items']['Row']
type Payment = Database['public']['Tables']['payments']['Row']
type Wedding = Database['public']['Tables']['weddings']['Row']

interface BudgetSummaryProps {
  items: BudgetItem[]
  payments: Payment[]
  wedding: Wedding | null
  onEditTarget: () => void
}

function formatEur(cents: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

export function BudgetSummary({ items, payments, wedding, onEditTarget }: BudgetSummaryProps) {
  const totalEstimated = items.reduce((s, i) => s + i.estimate_cents, 0)
  const totalCommitted = items.reduce((s, i) => s + (i.committed_cents ?? 0), 0)
  const totalPaid = payments
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + p.amount_cents, 0)
  const targetCents = wedding?.target_budget_cents ?? null
  const remaining = targetCents !== null ? targetCents - totalCommitted : null
  const overBudget = remaining !== null && remaining < 0

  return (
    <div className="card mb-6">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <h2 className="text-lg font-serif font-semibold flex-1">Plafond mariage</h2>
        {targetCents !== null && targetCents > 0 ? (
          <span className="text-xl font-semibold text-olive">{formatEur(targetCents)}</span>
        ) : (
          <span className="text-sm text-gray-400">Non défini</span>
        )}
        <button
          onClick={onEditTarget}
          className="flex items-center gap-1 text-xs text-olive hover:text-olive-700 transition-colors"
        >
          <Pencil className="w-3 h-3" />
          Modifier
        </button>
      </div>

      {overBudget && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4 text-red-700 text-sm">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Dépassement de {formatEur(Math.abs(remaining!))} par rapport au plafond
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <SummaryCard label="Estimé" value={formatEur(totalEstimated)} color="text-gray-700" />
        <SummaryCard label="Engagé" value={formatEur(totalCommitted)} color="text-terracotta" />
        <SummaryCard label="Payé" value={formatEur(totalPaid)} color="text-olive" />
        {remaining !== null && (
          <SummaryCard
            label="Restant"
            value={formatEur(remaining)}
            color={overBudget ? 'text-red-600' : 'text-citron-600'}
          />
        )}
      </div>
    </div>
  )
}

function SummaryCard({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color: string
}) {
  return (
    <div className="bg-ecru rounded-lg p-3 text-center">
      <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-lg font-semibold ${color}`}>{value}</p>
    </div>
  )
}
