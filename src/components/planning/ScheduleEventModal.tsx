import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import type { ScheduleEvent } from './planningTypes'
import { ASSIGNEE_LABELS } from './planningTypes'
import type { Assignee } from '../../types/index'

const schema = z.object({
  title: z.string().min(1, 'Le titre est requis'),
  description: z.string().optional(),
  start_time: z.string().min(1, "L'heure de début est requise"),
  end_time: z.string().optional(),
  location: z.string().optional(),
  assignee: z.enum(['matthieu', 'stephanie', 'both'] as const).nullable().optional(),
  notes: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

interface ScheduleEventModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: FormValues) => Promise<void>
  initialValues?: Partial<ScheduleEvent>
  mode: 'create' | 'edit'
}

export default function ScheduleEventModal({
  open,
  onClose,
  onSubmit,
  initialValues,
  mode,
}: ScheduleEventModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      start_time: '',
      end_time: '',
      location: '',
      assignee: null,
      notes: '',
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        title: initialValues?.title ?? '',
        description: initialValues?.description ?? '',
        start_time: initialValues?.start_time ?? '',
        end_time: initialValues?.end_time ?? '',
        location: initialValues?.location ?? '',
        assignee: initialValues?.assignee ?? null,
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
            {mode === 'create' ? 'Ajouter un événement' : 'Modifier l\'événement'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Titre <span className="text-red-500">*</span>
            </label>
            <input {...register('title')} className="input-field" placeholder="Cérémonie civile, Cocktail…" />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Début <span className="text-red-500">*</span>
              </label>
              <input {...register('start_time')} type="time" className="input-field" />
              {errors.start_time && <p className="mt-1 text-xs text-red-600">{errors.start_time.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fin</label>
              <input {...register('end_time')} type="time" className="input-field" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lieu</label>
            <input {...register('location')} className="input-field" placeholder="Salle des fêtes, Jardin…" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Responsable</label>
            <select {...register('assignee')} className="input-field">
              <option value="">— Aucun —</option>
              {assignees.map((a) => (
                <option key={a} value={a}>{ASSIGNEE_LABELS[a]}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              {...register('description')}
              rows={2}
              className="input-field resize-none"
              placeholder="Détails…"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              {...register('notes')}
              rows={2}
              className="input-field resize-none"
              placeholder="Notes internes…"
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
