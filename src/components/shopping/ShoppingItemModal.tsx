import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import type { ShoppingItem } from './shoppingTypes'
import {
  SHOPPING_CATEGORY_LABELS,
  SHOPPING_STATUS_LABELS,
  ALL_CATEGORIES,
  ALL_STATUSES,
} from './shoppingTypes'
import type { Vendor, BudgetItem } from './shoppingTypes'
import type { Assignee } from '../../types/index'

const schema = z.object({
  label: z.string().min(1, "Le nom est requis"),
  kind: z.enum(['buy', 'rent'] as const),
  category: z.enum(['mobilier', 'vaisselle', 'decoration', 'eclairage', 'bar', 'infrastructure', 'autre'] as const),
  quantity: z.number().int().min(1, 'La quantité doit être ≥ 1'),
  unit_price_euros: z.number().min(0, 'Le prix doit être positif'),
  url: z.string().url('URL invalide').optional().or(z.literal('')),
  vendor_id: z.string().optional(),
  budget_item_id: z.string().optional(),
  assignee: z.enum(['matthieu', 'stephanie', 'both'] as const).optional(),
  status: z.enum(['planned', 'ordered', 'received', 'cancelled'] as const),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface ShoppingItemModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: FormValues) => Promise<void>
  initialValues?: Partial<ShoppingItem>
  vendors: Vendor[]
  budgetItems: BudgetItem[]
  mode: 'create' | 'edit'
}

export default function ShoppingItemModal({
  open,
  onClose,
  onSubmit,
  initialValues,
  vendors,
  budgetItems,
  mode,
}: ShoppingItemModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      label: '',
      kind: 'buy',
      category: 'decoration',
      quantity: 1,
      unit_price_euros: 0,
      url: '',
      vendor_id: '',
      budget_item_id: '',
      assignee: undefined,
      status: 'planned',
      notes: '',
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        label: initialValues?.label ?? '',
        kind: initialValues?.kind ?? 'buy',
        category: initialValues?.category ?? 'decoration',
        quantity: initialValues?.quantity ?? 1,
        unit_price_euros: initialValues?.unit_price_cents != null ? initialValues.unit_price_cents / 100 : 0,
        url: initialValues?.url ?? '',
        vendor_id: initialValues?.vendor_id ?? '',
        budget_item_id: initialValues?.budget_item_id ?? '',
        assignee: initialValues?.assignee ?? undefined,
        status: initialValues?.status ?? 'planned',
        notes: initialValues?.notes ?? '',
      })
    }
  }, [open, initialValues, reset])

  if (!open) return null

  const handleFormSubmit = async (values: FormValues) => {
    await onSubmit(values)
    onClose()
  }

  const assignees: Assignee[] = ['matthieu', 'stephanie', 'both']

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-semibold text-gray-900">
            {mode === 'create' ? 'Ajouter un article' : "Modifier l'article"}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4">
          {/* Label */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Article <span className="text-red-500">*</span>
            </label>
            <input {...register('label')} className="input-field" placeholder="Tables en bois, Verres à vin…" />
            {errors.label && <p className="mt-1 text-xs text-red-600">{errors.label.message}</p>}
          </div>

          {/* Kind + Category */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select {...register('kind')} className="input-field">
                <option value="buy">Achat</option>
                <option value="rent">Location</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
              <select {...register('category')} className="input-field">
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{SHOPPING_CATEGORY_LABELS[c]}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Quantity + Price */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantité</label>
              <input
                {...register('quantity')}
                type="number"
                min="1"
                className="input-field"
              />
              {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prix unitaire (€)</label>
              <input
                {...register('unit_price_euros')}
                type="number"
                min="0"
                step="0.01"
                className="input-field"
              />
              {errors.unit_price_euros && <p className="mt-1 text-xs text-red-600">{errors.unit_price_euros.message}</p>}
            </div>
          </div>

          {/* Status + Assignee */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select {...register('status')} className="input-field">
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>{SHOPPING_STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Responsable</label>
              <select {...register('assignee')} className="input-field">
                <option value="">— Aucun —</option>
                {assignees.map((a) => (
                  <option key={a} value={a}>
                    {a === 'matthieu' ? 'Matthieu' : a === 'stephanie' ? 'Stéphanie' : 'Tous les deux'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lien produit</label>
            <input {...register('url')} type="url" className="input-field" placeholder="https://…" />
            {errors.url && <p className="mt-1 text-xs text-red-600">{errors.url.message}</p>}
          </div>

          {/* Vendor */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fournisseur</label>
            <select {...register('vendor_id')} className="input-field">
              <option value="">— Aucun —</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>

          {/* Budget item */}
          {budgetItems.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ligne budgétaire</label>
              <select {...register('budget_item_id')} className="input-field">
                <option value="">— Aucune —</option>
                {budgetItems.map((b) => (
                  <option key={b.id} value={b.id}>{b.label}</option>
                ))}
              </select>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              {...register('notes')}
              rows={2}
              className="input-field resize-none"
              placeholder="Remarques, dimensions…"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 btn-primary text-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Enregistrement…' : mode === 'create' ? 'Ajouter' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
