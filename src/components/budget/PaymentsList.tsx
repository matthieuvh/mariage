import { useState } from 'react'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { PaymentForm } from './PaymentForm'
import type { PaymentFormValues } from './PaymentForm'
import type { Database } from '../../types/database'

type Payment = Database['public']['Tables']['payments']['Row']

const STATUS_LABELS: Record<Payment['status'], string> = {
  pending: 'En attente',
  paid: 'Payé',
  overdue: 'En retard',
}

const STATUS_STYLES: Record<Payment['status'], string> = {
  pending: 'text-citron-700',
  paid: 'text-olive',
  overdue: 'text-red-600',
}

function formatEur(cents: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

interface PaymentsListProps {
  payments: Payment[]
  onAdd: (values: PaymentFormValues) => Promise<void>
  onEdit: (id: string, values: PaymentFormValues) => Promise<void>
  onDelete: (id: string) => void
  isAdding: boolean
  isEditing: boolean
}

export function PaymentsList({
  payments,
  onAdd,
  onEdit,
  onDelete,
  isAdding,
  isEditing,
}: PaymentsListProps) {
  const [showAdd, setShowAdd] = useState(false)
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null)

  async function handleAdd(values: PaymentFormValues) {
    await onAdd(values)
    setShowAdd(false)
  }

  async function handleEdit(values: PaymentFormValues) {
    if (!editingPayment) return
    await onEdit(editingPayment.id, values)
    setEditingPayment(null)
  }

  return (
    <div className="mt-3 border-t border-gray-100 pt-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Échéances / Paiements
        </span>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-1 text-xs text-olive hover:text-olive-700 font-medium"
        >
          <Plus className="w-3.5 h-3.5" />
          Ajouter
        </button>
      </div>

      {payments.length === 0 ? (
        <p className="text-xs text-gray-400 italic">Aucun paiement enregistré</p>
      ) : (
        <ul className="space-y-1">
          {payments.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-2 text-xs text-gray-700 bg-ecru rounded px-2 py-1.5"
            >
              <span className="font-semibold text-olive">{formatEur(p.amount_cents)}</span>
              <span className="text-gray-400">·</span>
              <span className={`font-medium ${STATUS_STYLES[p.status]}`}>
                {STATUS_LABELS[p.status]}
              </span>
              {p.paid_at && (
                <>
                  <span className="text-gray-400">·</span>
                  <span className="text-gray-500">
                    payé le {format(new Date(p.paid_at), 'd MMM yyyy', { locale: fr })}
                  </span>
                </>
              )}
              {p.due_at && !p.paid_at && (
                <>
                  <span className="text-gray-400">·</span>
                  <span className="text-gray-500">
                    échéance {format(new Date(p.due_at), 'd MMM yyyy', { locale: fr })}
                  </span>
                </>
              )}
              {p.reference && (
                <>
                  <span className="text-gray-400">·</span>
                  <span className="text-gray-500 font-mono">{p.reference}</span>
                </>
              )}
              <div className="ml-auto flex items-center gap-1">
                <button
                  onClick={() => setEditingPayment(p)}
                  className="text-gray-400 hover:text-olive"
                  title="Modifier"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  onClick={() => onDelete(p.id)}
                  className="text-gray-400 hover:text-red-500"
                  title="Supprimer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {showAdd && (
        <PaymentForm
          onSubmit={handleAdd}
          onClose={() => setShowAdd(false)}
          isLoading={isAdding}
        />
      )}
      {editingPayment && (
        <PaymentForm
          payment={editingPayment}
          onSubmit={handleEdit}
          onClose={() => setEditingPayment(null)}
          isLoading={isEditing}
        />
      )}
    </div>
  )
}
