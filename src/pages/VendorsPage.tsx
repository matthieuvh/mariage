import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useWeddingId } from '../hooks/useWeddingId'
import { useRealtimeSubscription } from '../hooks/useRealtimeSubscription'
import { VendorCard } from '../components/vendors/VendorCard'
import { VendorForm, VENDOR_CATEGORIES, VENDOR_STATUSES } from '../components/vendors/VendorForm'
import { VendorDetail } from '../components/vendors/VendorDetail'
import type { VendorFormValues } from '../components/vendors/VendorForm'
import type { QuoteFormValues } from '../components/vendors/QuoteForm'
import type { Database } from '../types/database'

type Vendor = Database['public']['Tables']['vendors']['Row']
type VendorStatus = Vendor['status']
type VendorCategory = Vendor['category']
type Quote = Database['public']['Tables']['quotes']['Row']
type Comment = Database['public']['Tables']['comments']['Row']

const STATUS_TABS: { value: VendorStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Tous' },
  ...VENDOR_STATUSES,
]

export default function VendorsPage() {
  const weddingId = useWeddingId()
  const queryClient = useQueryClient()

  const [statusFilter, setStatusFilter] = useState<VendorStatus | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<VendorCategory | 'all'>('all')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null)
  const [deletingVendorId, setDeletingVendorId] = useState<string | null>(null)
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null)

  // ── Queries ─────────────────────────────────────────────────────────────────

  const { data: vendors = [], isLoading } = useQuery<Vendor[]>({
    queryKey: ['vendors', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('name')
      if (error) throw error
      return data
    },
  })

  const { data: quotes = [] } = useQuery<Quote[]>({
    queryKey: ['quotes', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quotes')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })

  const { data: comments = [] } = useQuery<Comment[]>({
    queryKey: ['vendor-comments', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('wedding_id', weddingId!)
        .eq('entity_type', 'vendor')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })

  // Realtime
  useRealtimeSubscription('vendors', [['vendors', weddingId ?? '']], weddingId)
  useRealtimeSubscription('quotes', [['quotes', weddingId ?? '']], weddingId)

  // ── Mutations ────────────────────────────────────────────────────────────────

  const createVendor = useMutation({
    mutationFn: async (values: VendorFormValues) => {
      const { error } = await supabase.from('vendors').insert({
        wedding_id: weddingId!,
        name: values.name,
        category: values.category,
        status: values.status,
        contact: values.contact || null,
        website: values.website || null,
        notes: values.notes || null,
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors', weddingId] })
      setShowForm(false)
    },
  })

  const updateVendor = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: VendorFormValues }) => {
      const { error } = await supabase
        .from('vendors')
        .update({
          name: values.name,
          category: values.category,
          status: values.status,
          contact: values.contact || null,
          website: values.website || null,
          notes: values.notes || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors', weddingId] })
      setEditingVendor(null)
      setShowForm(false)
    },
  })

  const deleteVendor = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('vendors').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors', weddingId] })
      queryClient.invalidateQueries({ queryKey: ['quotes', weddingId] })
      if (selectedVendorId === deletingVendorId) setSelectedVendorId(null)
      setDeletingVendorId(null)
    },
  })

  const bookVendor = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vendors')
        .update({ status: 'booked', updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vendors', weddingId] }),
  })

  const createQuote = useMutation({
    mutationFn: async ({
      vendorId,
      values,
    }: {
      vendorId: string
      values: QuoteFormValues
    }) => {
      const { error } = await supabase.from('quotes').insert({
        wedding_id: weddingId!,
        vendor_id: vendorId,
        amount_cents: values.amount_cents,
        valid_until: values.valid_until || null,
        status: values.status,
        scope: values.scope || null,
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quotes', weddingId] }),
  })

  const updateQuote = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: QuoteFormValues }) => {
      const { error } = await supabase
        .from('quotes')
        .update({
          amount_cents: values.amount_cents,
          valid_until: values.valid_until || null,
          status: values.status,
          scope: values.scope || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quotes', weddingId] }),
  })

  const deleteQuote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('quotes').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quotes', weddingId] }),
  })

  const acceptQuote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('quotes')
        .update({ status: 'accepted', updated_at: new Date().toISOString() })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quotes', weddingId] }),
  })

  // ── Handlers ─────────────────────────────────────────────────────────────────

  async function handleVendorFormSubmit(values: VendorFormValues) {
    if (editingVendor) {
      await updateVendor.mutateAsync({ id: editingVendor.id, values })
    } else {
      await createVendor.mutateAsync(values)
    }
  }

  function handleEditVendor(vendor: Vendor) {
    setEditingVendor(vendor)
    setShowForm(true)
    setSelectedVendorId(null)
  }

  async function handleAddQuote(values: QuoteFormValues) {
    if (!selectedVendorId) return
    await createQuote.mutateAsync({ vendorId: selectedVendorId, values })
  }

  // ── Filtering ─────────────────────────────────────────────────────────────

  const filtered = vendors.filter((v) => {
    if (statusFilter !== 'all' && v.status !== statusFilter) return false
    if (categoryFilter !== 'all' && v.category !== categoryFilter) return false
    if (search && !v.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const selectedVendor = vendors.find((v) => v.id === selectedVendorId) ?? null
  const selectedVendorQuotes = quotes.filter((q) => q.vendor_id === selectedVendorId)
  const selectedVendorComments = comments.filter((c) => c.entity_id === selectedVendorId)

  // ── Render ────────────────────────────────────────────────────────────────

  if (!weddingId) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Chargement…</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-serif">Prestataires</h1>
        <button
          onClick={() => {
            setEditingVendor(null)
            setShowForm(true)
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Ajouter un prestataire
        </button>
      </div>

      {/* Filters */}
      <div className="card mb-5 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Rechercher par nom…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>

        {/* Status tabs */}
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((s) => (
            <button
              key={s.value}
              onClick={() => setStatusFilter(s.value as VendorStatus | 'all')}
              className={`badge cursor-pointer transition-colors ${
                statusFilter === s.value
                  ? 'bg-olive text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {s.label}
              {s.value !== 'all' && (
                <span className="ml-1 opacity-70">
                  ({vendors.filter((v) => v.status === s.value).length})
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`badge cursor-pointer transition-colors ${
              categoryFilter === 'all'
                ? 'bg-terracotta text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Toutes catégories
          </button>
          {VENDOR_CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() => setCategoryFilter(c.value)}
              className={`badge cursor-pointer transition-colors ${
                categoryFilter === c.value
                  ? 'bg-terracotta text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="text-center py-16 text-gray-400">Chargement…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          Aucun prestataire ne correspond aux filtres sélectionnés.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((vendor) => (
            <VendorCard
              key={vendor.id}
              vendor={vendor}
              onClick={() => setSelectedVendorId(vendor.id)}
              onEdit={(e) => {
                e.stopPropagation()
                handleEditVendor(vendor)
              }}
              onDelete={(e) => {
                e.stopPropagation()
                setDeletingVendorId(vendor.id)
              }}
              onBook={(e) => {
                e.stopPropagation()
                bookVendor.mutate(vendor.id)
              }}
            />
          ))}
        </div>
      )}

      {/* Vendor detail slide-over */}
      {selectedVendor && (
        <VendorDetail
          vendor={selectedVendor}
          quotes={selectedVendorQuotes}
          comments={selectedVendorComments}
          allVendors={vendors}
          allQuotes={quotes}
          onClose={() => setSelectedVendorId(null)}
          onEdit={() => handleEditVendor(selectedVendor)}
          onBook={() => bookVendor.mutate(selectedVendor.id)}
          onAddQuote={handleAddQuote}
          onEditQuote={(id, values) => updateQuote.mutateAsync({ id, values })}
          onDeleteQuote={(id) => deleteQuote.mutate(id)}
          onAcceptQuote={(id) => acceptQuote.mutate(id)}
          isAddingQuote={createQuote.isPending}
          isEditingQuote={updateQuote.isPending}
        />
      )}

      {/* Vendor form modal */}
      {showForm && (
        <VendorForm
          vendor={editingVendor}
          onSubmit={handleVendorFormSubmit}
          onClose={() => {
            setShowForm(false)
            setEditingVendor(null)
          }}
          isLoading={createVendor.isPending || updateVendor.isPending}
        />
      )}

      {/* Delete confirmation */}
      {deletingVendorId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
            <h3 className="font-serif text-lg font-semibold mb-2">Supprimer le prestataire ?</h3>
            <p className="text-sm text-gray-600 mb-5">
              Cette action supprimera également les devis associés. Elle est irréversible.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeletingVendorId(null)}
                className="btn-secondary"
              >
                Annuler
              </button>
              <button
                onClick={() => deleteVendor.mutate(deletingVendorId)}
                disabled={deleteVendor.isPending}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 font-medium transition-colors"
              >
                {deleteVendor.isPending ? 'Suppression…' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
