import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'
import type { Database } from '../../types/database'

type Vendor = Database['public']['Tables']['vendors']['Row']
type VendorCategory = Vendor['category']
type VendorStatus = Vendor['status']

export const VENDOR_CATEGORIES: { value: VendorCategory; label: string }[] = [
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
  { value: 'autre', label: 'Autre' },
]

export const VENDOR_STATUSES: { value: VendorStatus; label: string }[] = [
  { value: 'to_contact', label: 'À contacter' },
  { value: 'contacted', label: 'Contacté' },
  { value: 'quote_received', label: 'Devis reçu' },
  { value: 'shortlist', label: 'Shortlist' },
  { value: 'booked', label: 'Réservé' },
  { value: 'declined', label: 'Refusé' },
]

export interface VendorFormValues {
  name: string
  category: VendorCategory
  status: VendorStatus
  contact: string
  website: string
  notes: string
}

interface VendorFormProps {
  vendor?: Vendor | null
  onSubmit: (values: VendorFormValues) => Promise<void>
  onClose: () => void
  isLoading: boolean
}

export function VendorForm({ vendor, onSubmit, onClose, isLoading }: VendorFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<VendorFormValues>({
    defaultValues: {
      name: '',
      category: 'autre',
      status: 'to_contact',
      contact: '',
      website: '',
      notes: '',
    },
  })

  useEffect(() => {
    if (vendor) {
      reset({
        name: vendor.name,
        category: vendor.category as VendorCategory,
        status: vendor.status,
        contact: vendor.contact ?? '',
        website: vendor.website ?? '',
        notes: vendor.notes ?? '',
      })
    } else {
      reset({
        name: '',
        category: 'autre',
        status: 'to_contact',
        contact: '',
        website: '',
        notes: '',
      })
    }
  }, [vendor, reset])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h3 className="font-serif text-lg font-semibold">
            {vendor ? 'Modifier le prestataire' : 'Nouveau prestataire'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
            <input
              {...register('name', { required: 'Le nom est requis' })}
              type="text"
              placeholder="ex. Traiteur Dupont"
              className="input-field"
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
              <select {...register('category', { required: true })} className="input-field">
                {VENDOR_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select {...register('status')} className="input-field">
                {VENDOR_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contact (nom ou info)
            </label>
            <input
              {...register('contact')}
              type="text"
              placeholder="ex. Marie Dupont — +32 …"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Site web</label>
            <input
              {...register('website')}
              type="url"
              placeholder="https://…"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              {...register('notes')}
              rows={3}
              className="input-field resize-none"
              placeholder="Impressions, conditions, historique…"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Annuler
            </button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? 'Enregistrement…' : vendor ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
