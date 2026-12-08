import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'
import type { Database } from '../../types/database'

type BudgetItem = Database['public']['Tables']['budget_items']['Row']
type BudgetCategory = BudgetItem['category']
type BudgetStatus = BudgetItem['status']
type Vendor = Database['public']['Tables']['vendors']['Row']

export const BUDGET_CATEGORIES: { value: BudgetCategory; label: string }[] = [
  { value: 'lieu', label: 'Lieu' },
  { value: 'traiteur', label: 'Traiteur' },
  { value: 'fleurs', label: 'Fleurs' },
  { value: 'musique', label: 'Musique' },
  { value: 'photographie', label: 'Photographie' },
  { value: 'video', label: 'Vidéo' },
  { value: 'decoration', label: 'Décoration' },
  { value: 'tenues', label: 'Tenues' },
  { value: 'invitations', label: 'Invitations' },
  { value: 'transport', label: 'Transport' },
  { value: 'hebergement', label: 'Hébergement' },
  { value: 'ceremonie', label: 'Cérémonie' },
  { value: 'lune_de_miel', label: 'Lune de miel' },
  { value: 'autre', label: 'Autre' },
]

export const BUDGET_STATUSES: { value: BudgetStatus; label: string }[] = [
  { value: 'draft', label: 'Brouillon' },
  { value: 'quoted', label: 'Devis reçu' },
  { value: 'booked', label: 'Réservé' },
  { value: 'paid', label: 'Payé' },
]

export interface BudgetItemFormValues {
  category: BudgetCategory
  label: string
  estimate_cents: number
  committed_cents: number
  status: BudgetStatus
  notes: string
  vendor_id: string
}

interface BudgetItemFormProps {
  item?: BudgetItem | null
  vendors: Vendor[]
  onSubmit: (values: BudgetItemFormValues) => Promise<void>
  onClose: () => void
  isLoading: boolean
}

export function BudgetItemForm({
  item,
  vendors,
  onSubmit,
  onClose,
  isLoading,
}: BudgetItemFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BudgetItemFormValues>({
    defaultValues: {
      category: 'autre',
      label: '',
      estimate_cents: 0,
      committed_cents: 0,
      status: 'draft',
      notes: '',
      vendor_id: '',
    },
  })

  useEffect(() => {
    if (item) {
      reset({
        category: item.category as BudgetCategory,
        label: item.label,
        estimate_cents: item.estimate_cents / 100,
        committed_cents: (item.committed_cents ?? 0) / 100,
        status: item.status,
        notes: item.notes ?? '',
        vendor_id: item.vendor_id ?? '',
      })
    } else {
      reset({
        category: 'autre',
        label: '',
        estimate_cents: 0,
        committed_cents: 0,
        status: 'draft',
        notes: '',
        vendor_id: '',
      })
    }
  }, [item, reset])

  async function handleFormSubmit(data: BudgetItemFormValues) {
    await onSubmit({
      ...data,
      estimate_cents: Math.round(Number(data.estimate_cents) * 100),
      committed_cents: Math.round(Number(data.committed_cents) * 100),
      vendor_id: data.vendor_id || '',
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="font-serif text-lg font-semibold">
            {item ? 'Modifier la ligne' : 'Nouvelle ligne budget'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
              <select
                {...register('category', { required: 'Requis' })}
                className="input-field"
              >
                {BUDGET_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select {...register('status')} className="input-field">
                {BUDGET_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Libellé *</label>
            <input
              {...register('label', { required: 'Le libellé est requis' })}
              type="text"
              placeholder="ex. Traiteur principal"
              className="input-field"
            />
            {errors.label && (
              <p className="text-red-500 text-xs mt-1">{errors.label.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estimation (€)
              </label>
              <input
                {...register('estimate_cents', { min: 0 })}
                type="number"
                min="0"
                step="0.01"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Devis engagé (€)
              </label>
              <input
                {...register('committed_cents', { min: 0 })}
                type="number"
                min="0"
                step="0.01"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Prestataire</label>
            <select {...register('vendor_id')} className="input-field">
              <option value="">— Aucun —</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              {...register('notes')}
              rows={3}
              className="input-field resize-none"
              placeholder="Remarques, conditions particulières…"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Enregistrement…' : item ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
