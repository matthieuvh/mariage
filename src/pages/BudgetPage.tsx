import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Check, X as XIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useWeddingId } from '../hooks/useWeddingId'
import { useRealtimeSubscription } from '../hooks/useRealtimeSubscription'
import { BudgetSummary } from '../components/budget/BudgetSummary'
import { BudgetItemRow } from '../components/budget/BudgetItemRow'
import { BudgetItemForm, BUDGET_CATEGORIES, BUDGET_STATUSES } from '../components/budget/BudgetItemForm'
import { BudgetExport } from '../components/budget/BudgetExport'
import type { BudgetItemFormValues } from '../components/budget/BudgetItemForm'
import type { PaymentFormValues } from '../components/budget/PaymentForm'
import type { Database } from '../types/database'

type BudgetItem = Database['public']['Tables']['budget_items']['Row']
type Payment = Database['public']['Tables']['payments']['Row']
type BudgetCategory = BudgetItem['category']
type BudgetStatus = BudgetItem['status']
type Vendor = Database['public']['Tables']['vendors']['Row']
type Wedding = Database['public']['Tables']['weddings']['Row']

const STATUS_FILTER_OPTIONS: { value: BudgetStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Tous' },
  ...BUDGET_STATUSES,
]

export default function BudgetPage() {
  const weddingId = useWeddingId()
  const queryClient = useQueryClient()

  const [categoryFilter, setCategoryFilter] = useState<BudgetCategory | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<BudgetStatus | 'all'>('all')
  const [showItemForm, setShowItemForm] = useState(false)
  const [editingItem, setEditingItem] = useState<BudgetItem | null>(null)
  const [deletingItemId, setDeletingItemId] = useState<string | null>(null)

  // Target budget editing
  const [editingTarget, setEditingTarget] = useState(false)
  const [targetInput, setTargetInput] = useState('')

  // ── Queries ─────────────────────────────────────────────────────────────────

  const { data: wedding } = useQuery<Wedding | null>({
    queryKey: ['wedding', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('weddings')
        .select('*')
        .eq('id', weddingId!)
        .single()
      if (error) throw error
      return data
    },
  })

  const { data: items = [], isLoading: itemsLoading } = useQuery<BudgetItem[]>({
    queryKey: ['budget_items', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_items')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: true })
      if (error) throw error
      return data
    },
  })

  const { data: payments = [] } = useQuery<Payment[]>({
    queryKey: ['payments', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('wedding_id', weddingId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })

  const { data: vendors = [] } = useQuery<Vendor[]>({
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

  // Realtime
  useRealtimeSubscription('budget_items', [['budget_items', weddingId ?? '']], weddingId)
  useRealtimeSubscription('payments', [['payments', weddingId ?? '']], weddingId)

  // ── Mutations ────────────────────────────────────────────────────────────────

  const createItem = useMutation({
    mutationFn: async (values: BudgetItemFormValues) => {
      const { error } = await supabase.from('budget_items').insert({
        wedding_id: weddingId!,
        category: values.category,
        label: values.label,
        estimate_cents: values.estimate_cents,
        committed_cents: values.committed_cents || null,
        status: values.status,
        notes: values.notes || null,
        vendor_id: values.vendor_id || null,
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budget_items', weddingId] }),
  })

  const updateItem = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: BudgetItemFormValues }) => {
      const { error } = await supabase
        .from('budget_items')
        .update({
          category: values.category,
          label: values.label,
          estimate_cents: values.estimate_cents,
          committed_cents: values.committed_cents || null,
          status: values.status,
          notes: values.notes || null,
          vendor_id: values.vendor_id || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['budget_items', weddingId] }),
  })

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('budget_items').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget_items', weddingId] })
      queryClient.invalidateQueries({ queryKey: ['payments', weddingId] })
      setDeletingItemId(null)
    },
  })

  const updateTarget = useMutation({
    mutationFn: async (cents: number) => {
      const { error } = await supabase
        .from('weddings')
        .update({ target_budget_cents: cents, updated_at: new Date().toISOString() })
        .eq('id', weddingId!)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wedding', weddingId] })
      setEditingTarget(false)
    },
  })

  const createPayment = useMutation({
    mutationFn: async ({
      budgetItemId,
      values,
    }: {
      budgetItemId: string
      values: PaymentFormValues
    }) => {
      const { error } = await supabase.from('payments').insert({
        wedding_id: weddingId!,
        budget_item_id: budgetItemId,
        amount_cents: values.amount_cents,
        paid_at: values.paid_at || null,
        due_at: values.due_at || null,
        status: values.status,
        reference: values.reference || null,
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['payments', weddingId] }),
  })

  const updatePayment = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: PaymentFormValues }) => {
      const { error } = await supabase
        .from('payments')
        .update({
          amount_cents: values.amount_cents,
          paid_at: values.paid_at || null,
          due_at: values.due_at || null,
          status: values.status,
          reference: values.reference || null,
        })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['payments', weddingId] }),
  })

  const deletePayment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('payments').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['payments', weddingId] }),
  })

  // ── Handlers ─────────────────────────────────────────────────────────────────

  async function handleItemFormSubmit(values: BudgetItemFormValues) {
    if (editingItem) {
      await updateItem.mutateAsync({ id: editingItem.id, values })
    } else {
      await createItem.mutateAsync(values)
    }
    setShowItemForm(false)
    setEditingItem(null)
  }

  function handleEditItem(item: BudgetItem) {
    setEditingItem(item)
    setShowItemForm(true)
  }

  function handleDeleteItem(id: string) {
    setDeletingItemId(id)
  }

  function confirmDeleteItem() {
    if (deletingItemId) deleteItem.mutate(deletingItemId)
  }

  function handleEditTarget() {
    const targetVal = wedding?.target_budget_cents
    setTargetInput(targetVal ? String((targetVal / 100).toFixed(0)) : '')
    setEditingTarget(true)
  }

  function handleSaveTarget() {
    const cents = Math.round(parseFloat(targetInput || '0') * 100)
    updateTarget.mutate(cents)
  }

  async function handleAddPayment(budgetItemId: string, values: PaymentFormValues) {
    await createPayment.mutateAsync({ budgetItemId, values })
  }

  async function handleEditPayment(id: string, values: PaymentFormValues) {
    await updatePayment.mutateAsync({ id, values })
  }

  // ── Filtering & grouping ──────────────────────────────────────────────────

  const filtered = items.filter((item) => {
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
    if (statusFilter !== 'all' && item.status !== statusFilter) return false
    return true
  })

  // Group by category for subtotals
  const grouped = filtered.reduce<Record<string, BudgetItem[]>>((acc, item) => {
    const key = item.category
    if (!acc[key]) acc[key] = []
    acc[key].push(item)
    return acc
  }, {})

  const vendorMap = Object.fromEntries(vendors.map((v) => [v.id, v]))

  function paymentsForItem(itemId: string): Payment[] {
    return payments.filter((p) => p.budget_item_id === itemId)
  }

  function formatEurCompact(cents: number): string {
    return new Intl.NumberFormat('fr-BE', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    }).format(cents / 100)
  }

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
        <h1 className="text-2xl font-serif">Budget</h1>
        <div className="flex items-center gap-3">
          <BudgetExport items={items} payments={payments} />
          <button
            onClick={() => {
              setEditingItem(null)
              setShowItemForm(true)
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Ajouter une ligne
          </button>
        </div>
      </div>

      {/* Summary + target edit */}
      {editingTarget ? (
        <div className="card mb-6 flex items-center gap-3">
          <label className="text-sm font-medium text-gray-700">Plafond mariage (€) :</label>
          <input
            type="number"
            min="0"
            step="100"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            className="input-field w-40"
            autoFocus
          />
          <button
            onClick={handleSaveTarget}
            disabled={updateTarget.isPending}
            className="text-olive hover:text-olive-700"
            title="Enregistrer"
          >
            <Check className="w-5 h-5" />
          </button>
          <button
            onClick={() => setEditingTarget(false)}
            className="text-gray-400 hover:text-gray-600"
            title="Annuler"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>
      ) : (
        <BudgetSummary
          items={items}
          payments={payments}
          wedding={wedding ?? null}
          onEditTarget={handleEditTarget}
        />
      )}

      {/* Filters */}
      <div className="card mb-5">
        {/* Category chips */}
        <div className="flex flex-wrap gap-2 mb-3">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`badge cursor-pointer transition-colors ${
              categoryFilter === 'all'
                ? 'bg-olive text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Toutes
          </button>
          {BUDGET_CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() => setCategoryFilter(c.value)}
              className={`badge cursor-pointer transition-colors ${
                categoryFilter === c.value
                  ? 'bg-olive text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTER_OPTIONS.map((s) => (
            <button
              key={s.value}
              onClick={() => setStatusFilter(s.value as BudgetStatus | 'all')}
              className={`badge cursor-pointer transition-colors ${
                statusFilter === s.value
                  ? 'bg-terracotta text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {itemsLoading ? (
        <div className="text-center py-16 text-gray-400">Chargement…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          Aucune ligne budget ne correspond aux filtres sélectionnés.
        </div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-ecru/60">
                <th className="px-3 py-3 w-8" />
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Catégorie
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Libellé
                </th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Estimation
                </th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Devis engagé
                </th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Payé
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Statut
                </th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(grouped).map(([cat, groupItems]) => {
                const catLabel =
                  BUDGET_CATEGORIES.find((c) => c.value === cat)?.label ?? cat
                const subtotalEst = groupItems.reduce((s, i) => s + i.estimate_cents, 0)
                const subtotalCommitted = groupItems.reduce(
                  (s, i) => s + (i.committed_cents ?? 0),
                  0,
                )
                const subtotalPaid = groupItems.reduce((s, i) => {
                  const paid = paymentsForItem(i.id)
                    .filter((p) => p.status === 'paid')
                    .reduce((ps, p) => ps + p.amount_cents, 0)
                  return s + paid
                }, 0)

                return (
                  <>
                    {/* Category header row */}
                    <tr key={`group-${cat}`} className="bg-ecru/30">
                      <td colSpan={3} className="px-4 py-2">
                        <span className="text-xs font-bold text-olive uppercase tracking-widest">
                          {catLabel}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-bold text-gray-500">
                        {formatEurCompact(subtotalEst)}
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-bold text-terracotta">
                        {subtotalCommitted > 0 ? formatEurCompact(subtotalCommitted) : '—'}
                      </td>
                      <td className="px-3 py-2 text-right text-xs font-bold text-olive">
                        {subtotalPaid > 0 ? formatEurCompact(subtotalPaid) : '—'}
                      </td>
                      <td colSpan={2} />
                    </tr>

                    {/* Item rows */}
                    {groupItems.map((item) => (
                      <BudgetItemRow
                        key={item.id}
                        item={item}
                        payments={paymentsForItem(item.id)}
                        vendor={item.vendor_id ? (vendorMap[item.vendor_id] ?? null) : null}
                        onEdit={handleEditItem}
                        onDelete={handleDeleteItem}
                        onAddPayment={handleAddPayment}
                        onEditPayment={handleEditPayment}
                        onDeletePayment={(id) => deletePayment.mutate(id)}
                        isAddingPayment={createPayment.isPending}
                        isEditingPayment={updatePayment.isPending}
                      />
                    ))}
                  </>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Item form modal */}
      {showItemForm && (
        <BudgetItemForm
          item={editingItem}
          vendors={vendors}
          onSubmit={handleItemFormSubmit}
          onClose={() => {
            setShowItemForm(false)
            setEditingItem(null)
          }}
          isLoading={createItem.isPending || updateItem.isPending}
        />
      )}

      {/* Delete confirmation modal */}
      {deletingItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6">
            <h3 className="font-serif text-lg font-semibold mb-2">Supprimer la ligne ?</h3>
            <p className="text-sm text-gray-600 mb-5">
              Cette action supprimera également les paiements associés. Elle est irréversible.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setDeletingItemId(null)}
                className="btn-secondary"
              >
                Annuler
              </button>
              <button
                onClick={confirmDeleteItem}
                disabled={deleteItem.isPending}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 font-medium transition-colors"
              >
                {deleteItem.isPending ? 'Suppression…' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
