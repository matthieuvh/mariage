import { useState } from 'react'
import { Star, Trash2, ExternalLink, FileText } from 'lucide-react'
import { clsx } from 'clsx'

// Live DB schema: inspirations has url (not image_url/source_url), document_id, etc.
export interface InspirationRow {
  id: string
  wedding_id: string
  title: string | null
  document_id: string | null
  url: string | null
  category: string
  notes: string | null
  is_favorite: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

interface InspirationCardProps {
  inspiration: InspirationRow
  onToggleFavorite: (id: string, current: boolean) => void
  onDelete: (id: string) => void
  onLightbox: (url: string) => void
}

const CATEGORY_LABELS: Record<string, string> = {
  decoration: 'Décoration',
  fleurs: 'Fleurs',
  tenues: 'Tenues',
  coiffure_maquillage: 'Coiffure & Maquillage',
  gateau: 'Gâteau',
  table: 'Tables',
  lieu: 'Lieu',
  photographie: 'Photographie',
  autre: 'Autre',
  tente: 'Tente',
  eclairage: 'Éclairage',
  traiteur: 'Traiteur',
}

export default function InspirationCard({ inspiration, onToggleFavorite, onDelete, onLightbox }: InspirationCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const url = inspiration.url
  const isPdf = url?.endsWith('.pdf') || url?.includes('/pdf/') || url?.includes('.pdf?')
  const isExternal = url?.startsWith('http') && !url?.includes('/storage/')

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden group hover:shadow-md transition-shadow">
      {/* Image / Thumbnail area */}
      <div
        className="relative bg-ecru/40 cursor-pointer overflow-hidden"
        style={{ paddingBottom: '66.67%' }}
        onClick={() => !isPdf && url && onLightbox(url)}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          {isPdf ? (
            <div className="flex flex-col items-center gap-2 text-gray-400">
              <FileText size={32} />
              <span className="text-xs">PDF</span>
            </div>
          ) : isExternal ? (
            <div className="flex flex-col items-center gap-2 text-gray-400 px-4">
              <ExternalLink size={28} />
              <span className="text-xs text-center line-clamp-2 text-gray-500 text-[11px]">
                {url}
              </span>
            </div>
          ) : url ? (
            <img
              src={url}
              alt={inspiration.title ?? 'Inspiration'}
              className="w-full h-full object-cover absolute inset-0 group-hover:scale-105 transition-transform duration-300"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-gray-300">
              <span className="text-3xl">🖼️</span>
            </div>
          )}
        </div>

        {/* Category badge */}
        <div className="absolute top-2 left-2">
          <span className="text-[10px] font-medium bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full text-gray-600 shadow-sm">
            {CATEGORY_LABELS[inspiration.category] ?? inspiration.category}
          </span>
        </div>

        {/* Favorite star */}
        <button
          onClick={e => { e.stopPropagation(); onToggleFavorite(inspiration.id, inspiration.is_favorite) }}
          className="absolute top-2 right-2 p-1.5 bg-white/90 backdrop-blur-sm rounded-full shadow-sm hover:bg-white transition-colors"
          title={inspiration.is_favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        >
          <Star
            size={14}
            className={clsx(
              'transition-colors',
              inspiration.is_favorite ? 'fill-citron text-citron' : 'text-gray-400'
            )}
          />
        </button>
      </div>

      {/* Card body */}
      <div className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {inspiration.title && (
              <p className="text-sm font-medium text-gray-800 truncate">{inspiration.title}</p>
            )}
            {inspiration.notes && (
              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{inspiration.notes}</p>
            )}
            {url && isExternal && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-olive hover:underline flex items-center gap-0.5 mt-1 truncate"
                onClick={e => e.stopPropagation()}
              >
                <ExternalLink size={10} />
                {url.replace(/^https?:\/\//, '').slice(0, 30)}…
              </a>
            )}
          </div>
          <div className="shrink-0">
            {confirmDelete ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => { onDelete(inspiration.id); setConfirmDelete(false) }}
                  className="text-xs text-red-600 font-medium hover:text-red-700"
                >
                  Oui
                </button>
                <span className="text-gray-300">|</span>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-gray-500"
                >
                  Non
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="text-gray-300 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                title="Supprimer"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
