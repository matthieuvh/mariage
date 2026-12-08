import { CheckCircle2 } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Database } from '../../types/database'

type Quote = Database['public']['Tables']['quotes']['Row']
type Vendor = Database['public']['Tables']['vendors']['Row']

function formatEur(cents: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(cents / 100)
}

const QUOTE_STATUS_STYLES: Record<Quote['status'], string> = {
  received: 'bg-gray-100 text-gray-600',
  accepted: 'bg-green-100 text-green-700',
  declined: 'bg-red-100 text-red-600',
}

const QUOTE_STATUS_LABELS: Record<Quote['status'], string> = {
  received: 'Reçu',
  accepted: 'Accepté',
  declined: 'Refusé',
}

interface QuoteCompareProps {
  quotes: Quote[]
  vendorMap: Record<string, Vendor>
  onAccept: (quoteId: string) => void
}

export function QuoteCompare({ quotes, vendorMap, onAccept }: QuoteCompareProps) {
  if (quotes.length === 0) {
    return (
      <p className="text-sm text-gray-400 italic">Aucun devis à comparer pour cette catégorie.</p>
    )
  }

  // Filter out quotes with null amount for comparison
  const withAmounts = quotes.filter((q): q is Quote & { amount_cents: number } => q.amount_cents !== null)
  const sorted = [...withAmounts].sort((a, b) => a.amount_cents - b.amount_cents)
  const minPrice = sorted[0]?.amount_cents ?? 0

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100">
            <th className="text-left pb-2 text-xs text-gray-500 font-semibold uppercase tracking-wide pr-4">
              Prestataire
            </th>
            <th className="text-right pb-2 text-xs text-gray-500 font-semibold uppercase tracking-wide pr-4">
              Montant
            </th>
            <th className="text-left pb-2 text-xs text-gray-500 font-semibold uppercase tracking-wide pr-4">
              Statut
            </th>
            <th className="text-left pb-2 text-xs text-gray-500 font-semibold uppercase tracking-wide pr-4">
              Valable jusqu'au
            </th>
            <th className="pb-2" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((quote) => {
            const vendor = vendorMap[quote.vendor_id]
            const isCheapest = quote.amount_cents === minPrice && sorted.length > 1
            const isAccepted = quote.status === 'accepted'

            return (
              <tr
                key={quote.id}
                className={`border-b border-gray-50 ${isAccepted ? 'bg-green-50/50' : ''}`}
              >
                <td className="py-2 pr-4">
                  <div className="flex items-center gap-2">
                    {isAccepted && <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />}
                    <span className="font-medium text-gray-800">
                      {vendor?.name ?? '—'}
                    </span>
                    {isCheapest && (
                      <span className="text-xs bg-citron/30 text-citron-700 px-1.5 py-0.5 rounded font-medium">
                        Moins cher
                      </span>
                    )}
                  </div>
                </td>
                <td className="py-2 pr-4 text-right font-semibold text-gray-800">
                  {formatEur(quote.amount_cents)}
                </td>
                <td className="py-2 pr-4">
                  <span className={`badge ${QUOTE_STATUS_STYLES[quote.status]}`}>
                    {QUOTE_STATUS_LABELS[quote.status]}
                  </span>
                </td>
                <td className="py-2 pr-4 text-gray-500">
                  {quote.valid_until
                    ? format(new Date(quote.valid_until), 'd MMM yyyy', { locale: fr })
                    : '—'}
                </td>
                <td className="py-2">
                  <div className="flex items-center gap-2 justify-end">
                    {quote.status !== 'accepted' && (
                      <button
                        onClick={() => onAccept(quote.id)}
                        className="text-xs text-green-700 hover:text-green-900 font-medium"
                      >
                        Accepter
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
