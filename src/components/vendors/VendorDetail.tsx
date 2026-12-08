import { useState } from 'react'
import {
  X,
  ExternalLink,
  Plus,
  Trash2,
  Pencil,
  CheckCircle2,
} from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { QuoteForm } from './QuoteForm'
import { QuoteCompare } from './QuoteCompare'
import type { QuoteFormValues } from './QuoteForm'
import type { Database } from '../../types/database'
import { VENDOR_CATEGORIES, VENDOR_STATUSES } from './VendorForm'

type Vendor = Database['public']['Tables']['vendors']['Row']
type Quote = Database['public']['Tables']['quotes']['Row']
type Comment = Database['public']['Tables']['comments']['Row']

function categoryLabel(cat: Vendor['category']): string {
  return VENDOR_CATEGORIES.find((c) => c.value === cat)?.label ?? cat
}

function statusLabel(status: Vendor['status']): string {
  return VENDOR_STATUSES.find((s) => s.value === status)?.label ?? status
}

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

type TabId = 'info' | 'devis' | 'historique'

interface VendorDetailProps {
  vendor: Vendor
  quotes: Quote[]
  comments: Comment[]
  allVendors: Vendor[]
  allQuotes: Quote[]
  onClose: () => void
  onEdit: () => void
  onBook: () => void
  onAddQuote: (values: QuoteFormValues) => Promise<void>
  onEditQuote: (id: string, values: QuoteFormValues) => Promise<void>
  onDeleteQuote: (id: string) => void
  onAcceptQuote: (id: string) => void
  isAddingQuote: boolean
  isEditingQuote: boolean
}

export function VendorDetail({
  vendor,
  quotes,
  comments,
  allVendors,
  allQuotes,
  onClose,
  onEdit,
  onBook,
  onAddQuote,
  onEditQuote,
  onDeleteQuote,
  onAcceptQuote,
  isAddingQuote,
  isEditingQuote,
}: VendorDetailProps) {
  const [activeTab, setActiveTab] = useState<TabId>('info')
  const [showQuoteForm, setShowQuoteForm] = useState(false)
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null)

  const isBooked = vendor.status === 'booked'

  // Quotes for same category (from other vendors too — for comparison)
  const categoryQuotes = allQuotes.filter((q) => {
    const v = allVendors.find((av) => av.id === q.vendor_id)
    return v?.category === vendor.category
  })

  const vendorMap = Object.fromEntries(allVendors.map((v) => [v.id, v]))

  async function handleAddQuote(values: QuoteFormValues) {
    await onAddQuote(values)
    setShowQuoteForm(false)
  }

  async function handleEditQuote(values: QuoteFormValues) {
    if (!editingQuote) return
    await onEditQuote(editingQuote.id, values)
    setEditingQuote(null)
  }

  const TABS: { id: TabId; label: string }[] = [
    { id: 'info', label: 'Informations' },
    { id: 'devis', label: `Devis (${quotes.length})` },
    { id: 'historique', label: `Historique (${comments.length})` },
  ]

  return (
    <>
      {/* Slide-over backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30"
        onClick={onClose}
        aria-label="Fermer"
      />

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-gray-100 shrink-0">
          <div className="min-w-0 pr-4">
            <h2 className="font-serif text-xl font-semibold text-gray-800 truncate">
              {vendor.name}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm text-gray-500">{categoryLabel(vendor.category)}</span>
              <span className="text-gray-300">·</span>
              <span className="text-sm text-gray-500">{statusLabel(vendor.status)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!isBooked && (
              <button
                onClick={onBook}
                className="flex items-center gap-1.5 text-sm text-green-700 border border-green-200 bg-green-50 rounded-lg px-3 py-1.5 hover:bg-green-100 transition-colors font-medium"
              >
                <CheckCircle2 className="w-4 h-4" />
                Réserver
              </button>
            )}
            <button onClick={onEdit} className="text-gray-400 hover:text-olive p-1" title="Modifier">
              <Pencil className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 shrink-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'border-olive text-olive'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* ── Info tab ── */}
          {activeTab === 'info' && (
            <div className="space-y-5">
              {/* Contact */}
              <section>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                  Contact
                </h3>
                <div className="space-y-2">
                  {vendor.contact && (
                    <p className="text-sm text-gray-700">{vendor.contact}</p>
                  )}
                  {vendor.website && (
                    <div className="flex items-center gap-2">
                      <ExternalLink className="w-4 h-4 text-gray-400" />
                      <a
                        href={vendor.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-olive hover:underline truncate"
                      >
                        {vendor.website}
                      </a>
                    </div>
                  )}
                </div>
                {!vendor.contact && !vendor.website && (
                  <p className="text-sm text-gray-400 italic">Aucun contact renseigné</p>
                )}
              </section>

              {/* Notes */}
              {vendor.notes && (
                <section>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                    Notes
                  </h3>
                  <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                    {vendor.notes}
                  </p>
                </section>
              )}

              {/* Meta */}
              <section>
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                  Informations
                </h3>
                <dl className="space-y-1 text-sm">
                  <div className="flex gap-2">
                    <dt className="text-gray-500 w-28 shrink-0">Ajouté le</dt>
                    <dd className="text-gray-700">
                      {format(new Date(vendor.created_at), 'd MMMM yyyy', { locale: fr })}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
          )}

          {/* ── Devis tab ── */}
          {activeTab === 'devis' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Devis de ce prestataire
                </h3>
                <button
                  onClick={() => setShowQuoteForm(true)}
                  className="flex items-center gap-1.5 text-sm text-olive font-medium hover:text-olive-700"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter
                </button>
              </div>

              {quotes.length === 0 ? (
                <p className="text-sm text-gray-400 italic">Aucun devis enregistré.</p>
              ) : (
                <ul className="space-y-3">
                  {quotes.map((quote) => (
                    <li
                      key={quote.id}
                      className={`rounded-lg border p-3 ${
                        quote.status === 'accepted'
                          ? 'border-green-200 bg-green-50/50'
                          : 'border-gray-100 bg-ecru/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-lg font-semibold text-gray-800">
                          {quote.amount_cents !== null ? formatEur(quote.amount_cents) : '—'}
                        </span>
                        <span className={`badge text-xs ${QUOTE_STATUS_STYLES[quote.status]}`}>
                          {QUOTE_STATUS_LABELS[quote.status]}
                        </span>
                      </div>
                      {quote.valid_until && (
                        <p className="text-xs text-gray-500 mt-1">
                          Valable jusqu'au{' '}
                          {format(new Date(quote.valid_until), 'd MMM yyyy', { locale: fr })}
                        </p>
                      )}
                      {quote.scope && (
                        <p className="text-xs text-gray-500 mt-1 italic">{quote.scope}</p>
                      )}
                      <div className="flex items-center gap-3 mt-2">
                        {quote.status !== 'accepted' && (
                          <button
                            onClick={() => onAcceptQuote(quote.id)}
                            className="text-xs text-green-700 hover:text-green-900 font-medium"
                          >
                            Accepter
                          </button>
                        )}
                        <button
                          onClick={() => setEditingQuote(quote)}
                          className="text-xs text-gray-400 hover:text-olive ml-auto"
                          title="Modifier"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => onDeleteQuote(quote.id)}
                          className="text-xs text-gray-400 hover:text-red-500"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {/* Category comparison */}
              {categoryQuotes.length > 1 && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 mt-6">
                    Comparaison — {VENDOR_CATEGORIES.find((c) => c.value === vendor.category)?.label}
                  </h3>
                  <QuoteCompare
                    quotes={categoryQuotes}
                    vendorMap={vendorMap}
                    onAccept={onAcceptQuote}
                  />
                </div>
              )}
            </div>
          )}

          {/* ── Historique tab ── */}
          {activeTab === 'historique' && (
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
                Historique et commentaires
              </h3>
              {comments.length === 0 ? (
                <p className="text-sm text-gray-400 italic">Aucune note.</p>
              ) : (
                <ul className="space-y-3">
                  {comments.map((c) => (
                    <li key={c.id} className="border-l-2 border-olive/30 pl-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-gray-600">
                          {c.author_id}
                        </span>
                        <span className="text-xs text-gray-400">
                          {format(new Date(c.created_at), 'd MMM yyyy à HH:mm', { locale: fr })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{c.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quote form modals */}
      {showQuoteForm && (
        <QuoteForm
          onSubmit={handleAddQuote}
          onClose={() => setShowQuoteForm(false)}
          isLoading={isAddingQuote}
        />
      )}
      {editingQuote && (
        <QuoteForm
          quote={editingQuote}
          onSubmit={handleEditQuote}
          onClose={() => setEditingQuote(null)}
          isLoading={isEditingQuote}
        />
      )}
    </>
  )
}
