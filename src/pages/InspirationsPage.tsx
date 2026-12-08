// @ts-nocheck
import { useState } from 'react'
import { Plus, Star, Loader2 } from 'lucide-react'
import { clsx } from 'clsx'
import { useWeddingId } from '../hooks/useWeddingId'
import {
  useInspirations,
  useToggleFavorite,
  useDeleteInspiration,
  useCreateInspiration,
  uploadInspirationFile,
  type InspirationCategoryFilter,
} from '../components/inspirations/useInspirations'
import InspirationCard from '../components/inspirations/InspirationCard'
import AddInspirationModal from '../components/inspirations/AddInspirationModal'
import Lightbox from '../components/inspirations/Lightbox'

type Filter = InspirationCategoryFilter | 'favoris'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'tente', label: 'Tente' },
  { value: 'decoration', label: 'Décoration' },
  { value: 'table', label: 'Tables' },
  { value: 'eclairage', label: 'Éclairage' },
  { value: 'tenues', label: 'Tenues' },
  { value: 'traiteur', label: 'Traiteur' },
  { value: 'fleurs', label: 'Fleurs' },
  { value: 'photographie', label: 'Photo' },
  { value: 'autre', label: 'Autre' },
  { value: 'favoris', label: 'Favoris' },
]

export default function InspirationsPage() {
  const weddingId = useWeddingId()
  const [filter, setFilter] = useState<Filter>('all')
  const [showModal, setShowModal] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const category = filter === 'favoris' ? 'all' : filter
  const { data: inspirations = [], isLoading } = useInspirations(category as InspirationCategoryFilter)
  const toggleFavorite = useToggleFavorite()
  const deleteInspiration = useDeleteInspiration()
  const createInspiration = useCreateInspiration()

  const filtered = filter === 'favoris'
    ? inspirations.filter(i => i.is_favorite)
    : inspirations

  const handleAdd = async (data: {
    title?: string
    category: string
    notes?: string
    source_url?: string
    image_url: string
    file?: File
  }) => {
    setUploading(true)
    try {
      let url = data.source_url || data.image_url || ''
      if (data.file && weddingId) {
        const result = await uploadInspirationFile(weddingId, data.file)
        url = result.url
      }

      await createInspiration.mutateAsync({
        title: data.title,
        category: data.category,
        notes: data.notes,
        url,
      })
      setShowModal(false)
    } catch (err) {
      console.error('Erreur ajout inspiration', err)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = (id: string) => {
    deleteInspiration.mutate({ id })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white shrink-0">
        <div>
          <h1 className="font-serif text-2xl font-bold text-gray-900">Inspirations</h1>
          <p className="text-sm text-gray-500 mt-0.5">{filtered.length} inspiration{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-olive text-white text-sm font-medium rounded-lg hover:bg-olive-600 transition-colors"
        >
          <Plus size={16} />
          Ajouter
        </button>
      </div>

      {/* Category filter chips */}
      <div className="flex gap-2 px-6 py-3 border-b border-gray-100 bg-white overflow-x-auto shrink-0">
        {FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={clsx(
              'flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all shrink-0',
              filter === f.value
                ? 'bg-olive text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {f.value === 'favoris' && <Star size={12} className={filter === 'favoris' ? 'fill-white' : ''} />}
            {f.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 size={24} className="animate-spin text-olive" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <div className="w-12 h-12 bg-ecru rounded-full flex items-center justify-center mb-3">
              <Star size={20} className="text-olive" />
            </div>
            <p className="text-gray-500 text-sm">
              {filter === 'favoris' ? "Aucun favori pour l'instant" : 'Aucune inspiration dans cette catégorie'}
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-3 text-sm text-olive hover:text-olive-700 font-medium"
            >
              Ajouter une inspiration
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map(inspiration => (
              <InspirationCard
                key={inspiration.id}
                inspiration={inspiration}
                onToggleFavorite={(id, current) => toggleFavorite.mutate({ id, is_favorite: !current })}
                onDelete={handleDelete}
                onLightbox={setLightboxUrl}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      {showModal && (
        <AddInspirationModal
          onAdd={handleAdd}
          onClose={() => setShowModal(false)}
          isLoading={uploading || createInspiration.isPending}
        />
      )}
      {lightboxUrl && <Lightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />}
    </div>
  )
}
