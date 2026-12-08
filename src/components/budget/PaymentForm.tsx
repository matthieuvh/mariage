import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'
import type { Database } from '../../types/database'

type Payment = Database['public']['Tables']['payments']['Row']
type PaymentStatus = Payment['status']

export interface PaymentFormValues {
  amount_cents: number
  paid_at: string
  due_at: string
  status: PaymentStatus
  reference: string
}

interface PaymentFormProps {
  payment?: Payment | null
  onSubmit: (values: PaymentFormValues) => Promise<void>
  onClose: () => void
  isLoading: boolean
}

export function PaymentForm({ payment, onSubmit, onClose, isLoading }: PaymentFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    defaultValues: {
      amount_cents: 0,
      paid_at: '',
      due_at: new Date().toISOString().slice(0, 10),
      status: 'pending',
      reference: '',
    },
  })

  useEffect(() => {
    if (payment) {
      reset({
        amount_cents: payment.amount_cents / 100,
        paid_at: payment.paid_at ?? '',
        due_at: payment.due_at ?? '',
        status: payment.status,
        reference: payment.reference ?? '',
      })
    } else {
      reset({
        amount_cents: 0,
        paid_at: '',
        due_at: new Date().toISOString().slice(0, 10),
        status: 'pending',
        reference: '',
      })
    }
  }, [payment, reset])

  async function handleFormSubmit(data: PaymentFormValues) {
    await onSubmit({
      ...data,
      amount_cents: Math.round(Number(data.amount_cents) * 100),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="font-serif text-lg font-semibold">
            {payment ? 'Modifier le paiement' : 'Ajouter un paiement'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Montant (€) *</label>
              <input
                {...register('amount_cents', {
                  required: 'Requis',
                  min: { value: 0.01, message: 'Doit être > 0' },
                })}
                type="number"
                min="0.01"
                step="0.01"
                className="input-field"
              />
              {errors.amount_cents && (
                <p className="text-red-500 text-xs mt-1">{errors.amount_cents.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select {...register('status')} className="input-field">
                <option value="pending">En attente</option>
                <option value="paid">Payé</option>
                <option value="overdue">En retard</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Échéance</label>
              <input
                {...register('due_at')}
                type="date"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date de paiement</label>
              <input
                {...register('paid_at')}
                type="date"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Référence</label>
            <input
              {...register('reference')}
              type="text"
              placeholder="ex. VIR-2024-001"
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Enregistrement…' : payment ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
