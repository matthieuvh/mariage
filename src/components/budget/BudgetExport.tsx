import { Download } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Database } from '../../types/database'
import { BUDGET_CATEGORIES, BUDGET_STATUSES } from './BudgetItemForm'

type BudgetItem = Database['public']['Tables']['budget_items']['Row']
type Payment = Database['public']['Tables']['payments']['Row']

function formatEur(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',')
}

function categoryLabel(cat: BudgetItem['category']): string {
  return BUDGET_CATEGORIES.find((c) => c.value === cat)?.label ?? cat
}

function statusLabel(status: BudgetItem['status']): string {
  return BUDGET_STATUSES.find((s) => s.value === status)?.label ?? status
}

function paymentStatusLabel(status: Payment['status']): string {
  const labels: Record<Payment['status'], string> = {
    pending: 'En attente',
    paid: 'Payé',
    overdue: 'En retard',
  }
  return labels[status] ?? status
}

interface BudgetExportProps {
  items: BudgetItem[]
  payments: Payment[]
}

export function BudgetExport({ items, payments }: BudgetExportProps) {
  function handleExport() {
    const rows: string[] = []

    // Items section
    rows.push('=== LIGNES BUDGET ===')
    rows.push(
      ['Catégorie', 'Libellé', 'Estimation (€)', 'Devis engagé (€)', 'Statut', 'Notes'].join(';'),
    )
    for (const item of items) {
      rows.push(
        [
          categoryLabel(item.category),
          `"${item.label.replace(/"/g, '""')}"`,
          formatEur(item.estimate_cents),
          formatEur(item.committed_cents ?? 0),
          statusLabel(item.status),
          `"${(item.notes ?? '').replace(/"/g, '""')}"`,
        ].join(';'),
      )
    }

    rows.push('')

    // Payments section
    rows.push('=== PAIEMENTS ===')
    rows.push(
      ['Montant (€)', 'Statut', 'Échéance', 'Date paiement', 'Référence'].join(';'),
    )
    for (const p of payments) {
      rows.push(
        [
          formatEur(p.amount_cents),
          paymentStatusLabel(p.status),
          p.due_at
            ? format(new Date(p.due_at), 'd MMM yyyy', { locale: fr })
            : '',
          p.paid_at
            ? format(new Date(p.paid_at), 'd MMM yyyy', { locale: fr })
            : '',
          p.reference ?? '',
        ].join(';'),
      )
    }

    const csvContent = '\uFEFF' + rows.join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `budget-mariage-${format(new Date(), 'yyyy-MM-dd')}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      onClick={handleExport}
      className="flex items-center gap-2 text-sm text-olive border border-olive/40 rounded-lg px-3 py-2 hover:bg-olive hover:text-white transition-colors"
    >
      <Download className="w-4 h-4" />
      Exporter CSV
    </button>
  )
}
