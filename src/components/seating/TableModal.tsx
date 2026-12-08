// @ts-nocheck
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import type { SeatingTableRow } from './useSeating'

const schema = z.object({
  name: z.string().min(1, 'Le nom est requis'),
  capacity: z.coerce.number().int().min(1).max(500),
  orientation: z.enum(['horizontal', 'vertical']),
})

type FormValues = z.infer<typeof schema>

interface TableModalProps {
  table?: SeatingTableRow | null
  onSave: (values: FormValues) => void
  onClose: () => void
  isLoading?: boolean
}

export default function TableModal({ table, onSave, onClose, isLoading }: TableModalProps) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: table?.name ?? '',
      capacity: table?.capacity ?? 50,
      orientation: table?.orientation ?? 'horizontal',
    },
  })

  useEffect(() => {
    reset({
      name: table?.name ?? '',
      capacity: table?.capacity ?? 50,
      orientation: table?.orientation ?? 'horizontal',
    })
  }, [table, reset])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="font-serif text-lg font-semibold text-gray-900">
            {table ? 'Modifier la table' : 'Nouvelle table'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSave)} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom de la table</label>
            <input
              {...register('name')}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-olive/40"
              placeholder="Table des mariés"
              autoFocus
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Capacité</label>
            <input
              {...register('capacity')}
              type="number"
              min={1}
              max={500}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-olive/40"
            />
            {errors.capacity && <p className="text-xs text-red-500 mt-1">{errors.capacity.message}</p>}
            <p className="text-xs text-gray-400 mt-1">
              Prévoir 15–17,5 m par tablée de 50 personnes (60–70 cm/personne, 2 côtés)
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Orientation</label>
            <select
              {...register('orientation')}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-olive/40 bg-white"
            >
              <option value="horizontal">Horizontale</option>
              <option value="vertical">Verticale</option>
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 bg-olive text-white text-sm font-medium rounded-lg hover:bg-olive-600 transition-colors disabled:opacity-60"
            >
              {isLoading ? 'Enregistrement…' : (table ? 'Modifier' : 'Créer')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
