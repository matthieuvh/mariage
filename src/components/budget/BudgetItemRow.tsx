import { useState } from 'react'
import { ChevronDown, ChevronRight, Pencil, Trash2, ExternalLink } from 'lucide-react'
import { PaymentsList } from './PaymentsList'
import type { PaymentFormValues } from './PaymentForm'
import type { Database } from '../../types/database'
import { BUDGET_CATEGORIES } from './BudgetItemForm'

type BudgetItem = Database['public']['Tables']['budget_items']['Row']
type Payment = Database['public']['Tables']['payments']['Row']
type Vendor = Database['public']['Tables']['vendors']['Row']

function formatEur(cents: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

function categoryLabel(cat: BudgetItem['category']): string {
  return BUDGET_CATEGORIES.find((c) => c.value === cat)?.label ?? cat
}

type StatusKey = BudgetItem['status']

const STATUS_CONFIG: Record<StatusKey, { label: string; className: string }> = {
  draft: { label: 'Brouillon', className: 'bg-gray-100 text-gray-600' },
  quoted: { label: 'Devis reçu', className: 'bg-blue-100 text-blue-700' },
  booked: { label: 'Réservé', className: 'bg-green-100 text-green-700' },
  paid: { label: 'Payé', className: 'bg-olive/20 text-olive-700' },
}

interface BudgetItemRowProps {
  item: BudgetItem
  payments: Payment[]
  vendor: Vendor | null
  onEdit: (item: BudgetItem) => void
  onDelete: (id: string) => void
  onAddPayment: (itemId: string, values: PaymentFormValues) => Promise<void>
  onEditPayment: (id: string, values: PaymentFormValues) => Promise<void>
  onDeletePayment: (id: string) => void
  isAddingPayment: boolean
  isEditingPayment: boolean
}

export function BudgetItemRow({
  item,
  payments,
  vendor,
  onEdit,
  onDelete,
  onAddPayment,
  onEditPayment,
  onDeletePayment,
  isAddingPayment,
  isEditingPayment,
}: BudgetItemRowProps) {
  const [expanded, setExpanded] = useState(false)
  const status = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.draft

  const paidTotal = payments
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + p.amount_cents, 0)

  return (
    <>
      <tr className="border-b border-gray-100 hover:bg-ecru/50 transition-colors">
        {/* Expand toggle */}
        <td className="px-3 py-3 w-8">
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-gray-400 hover:text-olive"
          >
            {expanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </td>

        {/* Category */}
        <td className="px-3 py-3 text-sm text-gray-600">
          {categoryLabel(item.category)}
        </td>

        {/* Label */}
        <td className="px-3 py-3 text-sm font-medium text-gray-800">
          <div className="flex items-center gap-2">
            {item.label}
            {vendor && (
              <span className="text-xs text-terracotta font-normal">
                · {vendor.name}
              </span>
            )}
          </div>
        </td>

        {/* Estimated */}
        <td className="px-3 py-3 text-sm text-right text-gray-600">
          {formatEur(item.estimate_cents)}
        </td>

        {/* Committed */}
        <td className="px-3 py-3 text-sm text-right font-semibold text-terracotta">
          {(item.committed_cents ?? 0) > 0 ? formatEur(item.committed_cents!) : '—'}
        </td>

        {/* Paid total */}
        <td className="px-3 py-3 text-sm text-right text-olive font-medium">
          {paidTotal > 0 ? formatEur(paidTotal) : '—'}
        </td>

        {/* Status */}
        <td className="px-3 py-3">
          <span className={`badge ${status.className}`}>{status.label}</span>
        </td>

        {/* Actions */}
        <td className="px-3 py-3">
          <div className="flex items-center gap-2 justify-end">
            {vendor?.website && (
              <a
                href={vendor.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-olive"
                title="Site prestataire"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              onClick={() => onEdit(item)}
              className="text-gray-400 hover:text-olive"
              title="Modifier"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="text-gray-400 hover:text-red-500"
              title="Supprimer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </td>
      </tr>

      {/* Expanded detail row */}
      {expanded && (
        <tr className="bg-gray-50/60">
          <td colSpan={8} className="px-6 py-3">
            {item.notes && (
              <p className="text-xs text-gray-600 mb-3 italic">{item.notes}</p>
            )}
            <PaymentsList
              payments={payments}
              onAdd={(values) => onAddPayment(item.id, values)}
              onEdit={onEditPayment}
              onDelete={onDeletePayment}
              isAdding={isAddingPayment}
              isEditing={isEditingPayment}
            />
          </td>
        </tr>
      )}
    </>
  )
}
