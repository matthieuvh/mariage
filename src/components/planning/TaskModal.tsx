import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import type { Task, TaskPriority, TaskStatus } from './planningTypes'
import { PRIORITY_LABELS, STATUS_LABELS, ASSIGNEE_LABELS } from './planningTypes'
import type { Assignee } from '../../types/index'

const schema = z.object({
  title: z.string().min(1, 'Le titre est requis'),
  description: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent'] as const),
  assignee: z.enum(['matthieu', 'stephanie', 'both'] as const).nullable().optional(),
  due_at: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done', 'cancelled'] as const),
  parent_id: z.string().nullable().optional(),
})

type FormValues = z.infer<typeof schema>

interface TaskModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (values: FormValues) => Promise<void>
  initialValues?: Partial<Task>
  parentTasks?: Task[] // top-level tasks available as parents
  isLoading?: boolean
  mode: 'create' | 'edit'
}

export default function TaskModal({
  open,
  onClose,
  onSubmit,
  initialValues,
  parentTasks = [],
  isLoading = false,
  mode,
}: TaskModalProps) {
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
      priority: 'medium',
      assignee: null,
      due_at: '',
      status: 'todo',
      parent_id: null,
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        title: initialValues?.title ?? '',
        description: initialValues?.description ?? '',
        priority: initialValues?.priority ?? 'medium',
        assignee: initialValues?.assignee ?? null,
        due_at: initialValues?.due_at ?? '',
        status: initialValues?.status ?? 'todo',
        parent_id: initialValues?.parent_id ?? null,
      })
    }
  }, [open, initialValues, reset])

  if (!open) return null

  const handleFormSubmit = async (values: FormValues) => {
    await onSubmit(values)
    onClose()
  }

  const priorities: TaskPriority[] = ['low', 'medium', 'high', 'urgent']
  const statuses: TaskStatus[] = ['todo', 'in_progress', 'done', 'cancelled']
  const assignees: Assignee[] = ['matthieu', 'stephanie', 'both']

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-semibold text-gray-900">
            {mode === 'create' ? 'Nouvelle tâche' : 'Modifier la tâche'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Titre <span className="text-red-500">*</span>
            </label>
            <input
              {...register('title')}
              className="input-field"
              placeholder="Nom de la tâche"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              {...register('description')}
              rows={3}
              className="input-field resize-none"
              placeholder="Détails de la tâche…"
            />
          </div>

          {/* Priority + Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priorité</label>
              <select {...register('priority')} className="input-field">
                {priorities.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select {...register('status')} className="input-field">
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Assignee + Due date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Responsable</label>
              <select {...register('assignee')} className="input-field">
                <option value="">— Aucun —</option>
                {assignees.map((a) => (
                  <option key={a} value={a}>
                    {ASSIGNEE_LABELS[a]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Échéance</label>
              <input {...register('due_at')} type="date" className="input-field" />
            </div>
          </div>

          {/* Parent task (sub-task selector) */}
          {parentTasks.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tâche parente <span className="text-gray-400 font-normal">(pour créer une sous-tâche)</span>
              </label>
              <select {...register('parent_id')} className="input-field">
                <option value="">— Tâche principale —</option>
                {parentTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Actions */}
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
              disabled={isSubmitting || isLoading}
              className="flex-1 btn-primary text-sm disabled:opacity-50"
            >
              {isSubmitting || isLoading ? 'Enregistrement…' : mode === 'create' ? 'Créer' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
