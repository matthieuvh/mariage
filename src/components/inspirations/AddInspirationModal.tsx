// @ts-nocheck
import { useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Upload, Link, Image, AlertCircle, Loader2 } from 'lucide-react'
import { clsx } from 'clsx'
import type { InspirationCategory } from '../../types'

const CATEGORIES: { value: InspirationCategory; label: string }[] = [
  { value: 'decoration', label: 'Décoration' },
  { value: 'fleurs', label: 'Fleurs' },
  { value: 'tenues', label: 'Tenues' },
  { value: 'coiffure_maquillage', label: 'Coiffure & Maquillage' },
  { value: 'gateau', label: 'Gâteau' },
  { value: 'table', label: 'Tables' },
  { value: 'lieu', label: 'Lieu' },
  { value: 'photographie', label: 'Photographie' },
  { value: 'autre', label: 'Autre' },
]

const schema = z.object({
  title: z.string().optional(),
  category: z.enum(['decoration', 'fleurs', 'tenues', 'coiffure_maquillage', 'gateau', 'table', 'lieu', 'photographie', 'autre']),
  notes: z.string().optional(),
  source_url: z.string().url('URL invalide').optional().or(z.literal('')),
})

type FormValues = z.infer<typeof schema>

interface AddInspirationModalProps {
  onAdd: (data: {
    title?: string
    category: InspirationCategory
    notes?: string
    source_url?: string
    image_url: string
    file?: File
    storagePath?: string
  }) => void
  onClose: () => void
  isLoading?: boolean
}

export default function AddInspirationModal({ onAdd, onClose, isLoading }: AddInspirationModalProps) {
  const [mode, setMode] = useState<'url' | 'file'>('url')
  const [file, setFile] = useState<File | null>(null)
  const [filePreview, setFilePreview] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'decoration' },
  })

  const handleFile = (f: File | undefined) => {
    setFileError(null)
    if (!f) return
    if (f.size > 10 * 1024 * 1024) {
      setFileError('Fichier trop volumineux (max 10 Mo)')
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'].includes(f.type)) {
      setFileError('Format non supporté (image ou PDF uniquement)')
      return
    }
    setFile(f)
    if (f.type !== 'application/pdf') {
      const reader = new FileReader()
      reader.onload = e => setFilePreview(e.target?.result as string)
      reader.readAsDataURL(f)
    } else {
      setFilePreview(null)
    }
  }

  const onSubmit = (values: FormValues) => {
    if (mode === 'file' && !file) {
      setFileError('Sélectionnez un fichier')
      return
    }
    if (mode === 'url' && !values.source_url) {
      return
    }

    onAdd({
      title: values.title || undefined,
      category: values.category,
      notes: values.notes || undefined,
      source_url: values.source_url || undefined,
      image_url: mode === 'file' ? (filePreview ?? 'pending') : (values.source_url ?? ''),
      file: mode === 'file' ? (file ?? undefined) : undefined,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-100 shrink-0">
          <h2 className="font-serif text-lg font-semibold text-gray-900">Nouvelle inspiration</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Titre (optionnel)</label>
            <input
              {...register('title')}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-olive/40"
              placeholder="Ma belle inspiration"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie</label>
            <select
              {...register('category')}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-olive/40"
            >
              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Source</label>
            <div className="flex border border-gray-200 rounded-lg overflow-hidden mb-3">
              <button
                type="button"
                onClick={() => setMode('url')}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-1.5 py-2 text-sm transition-colors',
                  mode === 'url' ? 'bg-olive text-white' : 'text-gray-600 hover:bg-gray-50'
                )}
              >
                <Link size={14} /> URL
              </button>
              <button
                type="button"
                onClick={() => setMode('file')}
                className={clsx(
                  'flex-1 flex items-center justify-center gap-1.5 py-2 text-sm transition-colors border-l border-gray-200',
                  mode === 'file' ? 'bg-olive text-white' : 'text-gray-600 hover:bg-gray-50'
                )}
              >
                <Upload size={14} /> Fichier
              </button>
            </div>

            {mode === 'url' ? (
              <div>
                <input
                  {...register('source_url')}
                  type="url"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-olive/40"
                  placeholder="https://www.pinterest.com/…"
                />
                {errors.source_url && (
                  <p className="text-xs text-red-500 mt-1">{errors.source_url.message}</p>
                )}
              </div>
            ) : (
              <div>
                <div
                  onClick={() => fileRef.current?.click()}
                  className={clsx(
                    'border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors',
                    file ? 'border-olive/40 bg-olive/5' : 'border-gray-200 hover:border-olive/30 hover:bg-gray-50'
                  )}
                >
                  {filePreview ? (
                    <img src={filePreview} alt="Aperçu" className="max-h-32 mx-auto rounded-md object-contain" />
                  ) : file ? (
                    <div className="flex flex-col items-center gap-1 text-olive">
                      <Image size={28} />
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-gray-400">{(file.size / 1024 / 1024).toFixed(2)} Mo</p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-gray-400">
                      <Upload size={28} />
                      <p className="text-sm">Cliquez pour choisir un fichier</p>
                      <p className="text-xs">Image ou PDF, max 10 Mo</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={e => handleFile(e.target.files?.[0])}
                />
                {fileError && (
                  <div className="mt-1.5 flex items-center gap-1 text-xs text-red-500">
                    <AlertCircle size={12} />
                    {fileError}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optionnel)</label>
            <textarea
              {...register('notes')}
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-olive/40 resize-none"
              placeholder="Mes notes sur cette inspiration…"
            />
          </div>
        </form>

        <div className="flex justify-end gap-3 p-5 border-t border-gray-100 shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors">
            Annuler
          </button>
          <button
            onClick={handleSubmit(onSubmit)}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 bg-olive text-white text-sm font-medium rounded-lg hover:bg-olive-600 transition-colors disabled:opacity-60"
          >
            {isLoading && <Loader2 size={14} className="animate-spin" />}
            Ajouter
          </button>
        </div>
      </div>
    </div>
  )
}
