import { X, AlertTriangle } from 'lucide-react'
import type { Guest } from './guestTypes'

interface DietaryModalProps {
  guest: Guest | null
  onClose: () => void
}

export default function DietaryModal({ guest, onClose }: DietaryModalProps) {
  if (!guest) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-500" />
            <h2 className="font-semibold text-gray-900">Régime alimentaire</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={18} className="text-gray-500" />
          </button>
        </div>
        <div className="p-6">
          <p className="text-sm font-medium text-gray-700 mb-1">
            {guest.name}
          </p>
          {guest.dietary_notes ? (
            <div className="mt-3 bg-amber-50 border border-amber-100 rounded-xl p-4">
              <p className="text-sm text-amber-900 leading-relaxed">{guest.dietary_notes}</p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-400 italic">Aucune information alimentaire enregistrée.</p>
          )}
          <p className="mt-4 text-xs text-gray-400">
            Ces données sont sensibles et ne sont pas affichées dans le tableau principal.
          </p>
        </div>
        <div className="px-6 pb-6">
          <button onClick={onClose} className="w-full btn-secondary text-sm">Fermer</button>
        </div>
      </div>
    </div>
  )
}
