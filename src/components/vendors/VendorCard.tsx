import { ExternalLink, Pencil, Trash2, CheckCircle2 } from 'lucide-react'
import type { Database } from '../../types/database'
import { VENDOR_CATEGORIES, VENDOR_STATUSES } from './VendorForm'

type Vendor = Database['public']['Tables']['vendors']['Row']
type VendorStatus = Vendor['status']

const STATUS_STYLES: Record<VendorStatus, string> = {
  to_contact: 'bg-gray-100 text-gray-600',
  contacted: 'bg-blue-100 text-blue-700',
  quote_received: 'bg-citron/30 text-citron-700',
  shortlist: 'bg-purple-100 text-purple-700',
  booked: 'bg-green-100 text-green-700',
  declined: 'bg-red-100 text-red-600',
}

function statusLabel(status: VendorStatus): string {
  return VENDOR_STATUSES.find((s) => s.value === status)?.label ?? status
}

function categoryLabel(cat: Vendor['category']): string {
  return VENDOR_CATEGORIES.find((c) => c.value === cat)?.label ?? cat
}

interface VendorCardProps {
  vendor: Vendor
  onClick: () => void
  onEdit: (e: React.MouseEvent) => void
  onDelete: (e: React.MouseEvent) => void
  onBook: (e: React.MouseEvent) => void
}

export function VendorCard({ vendor, onClick, onEdit, onDelete, onBook }: VendorCardProps) {
  const isBooked = vendor.status === 'booked'

  return (
    <div
      className="card cursor-pointer hover:shadow-md transition-shadow flex flex-col gap-3"
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-serif text-base font-semibold text-gray-800 truncate">
            {vendor.name}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">{categoryLabel(vendor.category)}</p>
        </div>
        <span className={`badge shrink-0 ${STATUS_STYLES[vendor.status]}`}>
          {statusLabel(vendor.status)}
        </span>
      </div>

      {/* Contact info */}
      <div className="space-y-1 text-sm text-gray-600">
        {vendor.contact && (
          <p className="text-xs text-gray-500">{vendor.contact}</p>
        )}
        {vendor.website && (
          <div className="flex items-center gap-1.5">
            <ExternalLink className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <a
              href={vendor.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-olive hover:underline truncate"
              onClick={(e) => e.stopPropagation()}
            >
              {vendor.website.replace(/^https?:\/\//, '')}
            </a>
          </div>
        )}
      </div>

      {/* Notes preview */}
      {vendor.notes && (
        <p className="text-xs text-gray-500 line-clamp-2 italic border-t border-gray-100 pt-2">
          {vendor.notes}
        </p>
      )}

      {/* Footer actions */}
      <div className="flex items-center gap-2 pt-1 mt-auto border-t border-gray-100">
        {!isBooked && (
          <button
            onClick={onBook}
            className="flex items-center gap-1 text-xs text-green-700 border border-green-200 bg-green-50 rounded-md px-2 py-1 hover:bg-green-100 transition-colors"
            title="Marquer comme réservé"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Réserver
          </button>
        )}

        <button
          onClick={onEdit}
          className={`${!isBooked ? '' : 'ml-auto'} text-gray-400 hover:text-olive`}
          title="Modifier"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          onClick={onDelete}
          className="text-gray-400 hover:text-red-500"
          title="Supprimer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
