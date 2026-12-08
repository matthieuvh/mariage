import { useState } from 'react'
import { ChevronDown, ChevronUp, Info } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface ContextPanelProps {
  weddingTitle?: string
  eventDate?: string | null
  budgetTotalCents?: number
}

export default function ContextPanel({ weddingTitle, eventDate, budgetTotalCents }: ContextPanelProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-gray-100 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-3 py-2 bg-ecru/40 hover:bg-ecru/60 transition-colors text-xs text-gray-600"
      >
        <div className="flex items-center gap-1.5">
          <Info size={12} />
          <span className="font-medium">Contexte envoyé à l'IA</span>
        </div>
        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
      </button>

      {open && (
        <div className="p-3 bg-white border-t border-gray-100 space-y-2">
          <Row label="Mariage" value={weddingTitle ?? '—'} />
          <Row
            label="Date"
            value={eventDate
              ? format(new Date(eventDate), 'd MMMM yyyy', { locale: fr })
              : 'Non définie'
            }
          />
          <Row
            label="Budget total"
            value={budgetTotalCents
              ? `${(budgetTotalCents / 100).toLocaleString('fr-FR')} €`
              : '—'
            }
          />
          <p className="text-[10px] text-gray-400 italic border-t border-gray-50 pt-2">
            Aucune donnée personnelle (notes diététiques, contacts) n'est transmise.
          </p>
        </div>
      )}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="text-xs font-medium text-gray-700">{value}</span>
    </div>
  )
}
