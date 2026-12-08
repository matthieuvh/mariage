import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'
import type { Database } from '../../types/database'

type Quote = Database['public']['Tables']['quotes']['Row']
type QuoteStatus = Quote['status']

export interface QuoteFormValues {
  amount_cents: number
  valid_until: string
  status: QuoteStatus
  scope: string
}

interface QuoteFormProps {
  quote?: Quote | null
  onSubmit: (values: QuoteFormValues) => Promise<void>
  onClose: () => void
  isLoading: boolean
}

export function QuoteForm({ quote, onSubmit, onClose, isLoading }: QuoteFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<QuoteFormValues>({
    defaultValues: {
      amount_cents: 0,
      valid_until: '',
      status: 'received',
      scope: '',
    },
  })

  useEffect(() => {
    if (quote) {
      reset({
        amount_cents: (quote.amount_cents ?? 0) / 100,
        valid_until: quote.valid_until ?? '',
        status: quote.status,
        scope: quote.scope ?? '',
      })
    } else {
      reset({
        amount_cents: 0,
        valid_until: '',
        status: 'received',
        scope: '',
      })
    }
  }, [quote, reset])

  async function handleFormSubmit(data: QuoteFormValues) {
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
            {quote ? 'Modifier le devis' : 'Ajouter un devis'}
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
                <option value="received">Reçu</option>
                <option value="accepted">Accepté</option>
                <option value="declined">Refusé</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Valable jusqu'au
            </label>
            <input {...register('valid_until')} type="date" className="input-field" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Périmètre / description
            </label>
            <textarea
              {...register('scope')}
              rows={3}
              className="input-field resize-none"
              placeholder="Ce qui est inclus dans ce devis…"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Enregistrement…' : quote ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
