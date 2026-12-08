import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import type { Guest, RsvpStatus, AgeGroup } from './guestTypes'
import { RSVP_LABELS, AGE_GROUP_LABELS } from './guestTypes'

const schema = z.object({
  name: z.string().min(1, 'Le nom est requis'),
  household: z.string().optional(),
  age_group: z.enum(['adult', 'child'] as const),
  rsvp: z.enum(['pending', 'confirmed', 'declined', 'maybe'] as const),
  dietary_notes: z.string().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface GuestModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: FormValues) => Promise<void>
  initialValues?: Partial<Guest>
  mode: 'create' | 'edit'
}

export default function GuestModal({ open, onClose, onSubmit, initialValues, mode }: GuestModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      household: '',
      age_group: 'adult',
      rsvp: 'pending',
      dietary_notes: '',
      notes: '',
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        name: initialValues?.name ?? '',
        household: initialValues?.household ?? '',
        age_group: initialValues?.age_group ?? 'adult',
        rsvp: initialValues?.rsvp ?? 'pending',
        dietary_notes: initialValues?.dietary_notes ?? '',
        notes: initialValues?.notes ?? '',
      })
    }
  }, [open, initialValues, reset])

  if (!open) return null

  const handleFormSubmit = async (values: FormValues) => {
    await onSubmit(values)
    onClose()
  }

  const rsvpStatuses: RsvpStatus[] = ['pending', 'confirmed', 'declined', 'maybe']
  const ageGroups: AgeGroup[] = ['adult', 'child']

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-semibold text-gray-900">
            {mode === 'create' ? 'Ajouter un invité' : "Modifier l'invité"}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom complet <span className="text-red-500">*</span>
            </label>
            <input {...register('name')} className="input-field" placeholder="Marie Dupont" />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>

          {/* Household */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Foyer</label>
            <input
              {...register('household')}
              className="input-field"
              placeholder="Famille Dupont, Couple Martin…"
            />
            <p className="mt-1 text-xs text-gray-400">Regroupe les invités du même foyer</p>
          </div>

          {/* Age group + RSVP */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select {...register('age_group')} className="input-field">
                {ageGroups.map((a) => (
                  <option key={a} value={a}>{AGE_GROUP_LABELS[a]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">RSVP</label>
              <select {...register('rsvp')} className="input-field">
                {rsvpStatuses.map((r) => (
                  <option key={r} value={r}>{RSVP_LABELS[r]}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Dietary notes — marked sensitive */}
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
            <label className="block text-sm font-medium text-amber-800 mb-1">
              Régime alimentaire / Allergies
            </label>
            <textarea
              {...register('dietary_notes')}
              rows={2}
              className="input-field resize-none bg-white"
              placeholder="Végétarien, sans gluten, allergie aux noix…"
            />
            <p className="mt-1.5 text-xs text-amber-700">
              Données sensibles — ces informations ne sont pas affichées en clair dans le tableau.
            </p>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              {...register('notes')}
              rows={2}
              className="input-field resize-none"
              placeholder="Remarques, besoins particuliers…"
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
