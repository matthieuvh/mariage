// @ts-nocheck — custom table schema adapter
import { useState, useMemo } from 'react'
import {
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  ShoppingBag,
  Layers,
} from 'lucide-react'
import { clsx } from 'clsx'
import {
  useWeddingId,
  useShoppingItems,
  useCreateShoppingItem,
  useUpdateShoppingItem,
  useDeleteShoppingItem,
  useVendors,
  useBudgetItems,
} from '../components/shopping/useShopping'
import ShoppingItemModal from '../components/shopping/ShoppingItemModal'
import type { ShoppingItem, ShoppingKind, ShoppingStatus, ShoppingCategory, SortKey, SortDir } from '../components/shopping/shoppingTypes'
import {
  SHOPPING_STATUS_LABELS,
  SHOPPING_STATUS_COLORS,
  SHOPPING_CATEGORY_LABELS,
  ALL_CATEGORIES,
  ALL_STATUSES,
} from '../components/shopping/shoppingTypes'
import type { Assignee } from '../types/index'

type TabKind = 'buy' | 'rent'

function formatEuros(cents: number): string {
  return new Intl.NumberFormat('fr-BE', { style: 'currency', currency: 'EUR' }).format(cents / 100)
}

export default function ShoppingPage() {
  const [activeTab, setActiveTab] = useState<TabKind>('buy')
  const [filterCategory, setFilterCategory] = useState<ShoppingCategory | 'all'>('all')
  const [filterStatus, setFilterStatus] = useState<ShoppingStatus | 'all'>('all')
  const [sortKey, setSortKey] = useState<SortKey>('label')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [modalOpen, setModalOpen] = useState(false)
  const [editItem, setEditItem] = useState<ShoppingItem | null>(null)

  const { data: weddingId } = useWeddingId()
  const { data: allItems = [], isLoading } = useShoppingItems(weddingId)
  const { data: vendors = [] } = useVendors(weddingId)
  const { data: budgetItems = [] } = useBudgetItems(weddingId)
  const createItem = useCreateShoppingItem()
  const updateItem = useUpdateShoppingItem()
  const deleteItem = useDeleteShoppingItem()

  // Filter + sort
  const filteredItems = useMemo(() => {
    let items = allItems.filter((i) => i.kind === activeTab)
    if (filterCategory !== 'all') items = items.filter((i) => i.category === filterCategory)
    if (filterStatus !== 'all') items = items.filter((i) => i.status === filterStatus)

    items = [...items].sort((a, b) => {
      let aVal: string | number = ''
      let bVal: string | number = ''
      switch (sortKey) {
        case 'label': aVal = a.label; bVal = b.label; break
        case 'category': aVal = a.category; bVal = b.category; break
        case 'quantity': aVal = a.quantity; bVal = b.quantity; break
        case 'unit_price_cents': aVal = a.unit_price_cents; bVal = b.unit_price_cents; break
        case 'status': aVal = a.status; bVal = b.status; break
      }
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortDir === 'asc' ? aVal.localeCompare(bVal, 'fr') : bVal.localeCompare(aVal, 'fr')
      }
      return sortDir === 'asc' ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number)
    })
    return items
  }, [allItems, activeTab, filterCategory, filterStatus, sortKey, sortDir])

  // Totals
  const totals = useMemo(() => {
    const buy = allItems.filter((i) => i.kind === 'buy' && i.status !== 'cancelled')
    const rent = allItems.filter((i) => i.kind === 'rent' && i.status !== 'cancelled')
    return {
      buy: buy.reduce((s, i) => s + i.unit_price_cents * i.quantity, 0),
      rent: rent.reduce((s, i) => s + i.unit_price_cents * i.quantity, 0),
    }
  }, [allItems])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown size={13} className="text-gray-300" />
    return sortDir === 'asc' ? (
      <ArrowUp size={13} className="text-olive" />
    ) : (
      <ArrowDown size={13} className="text-olive" />
    )
  }

  const handleDelete = async (item: ShoppingItem) => {
    if (!confirm(`Supprimer "${item.label}" ?`)) return
    await deleteItem.mutateAsync({ id: item.id, wedding_id: weddingId! })
  }

  const handleQuickStatus = async (item: ShoppingItem) => {
    const cycle: ShoppingStatus[] = ['planned', 'ordered', 'received']
    const idx = cycle.indexOf(item.status)
    const next = cycle[(idx + 1) % cycle.length]
    await updateItem.mutateAsync({
      id: item.id,
      wedding_id: weddingId!,
      updates: { status: next },
    })
  }

  const handleSubmit = async (values: {
    label: string
    kind: ShoppingKind
    category: ShoppingCategory
    quantity: number
    unit_price_euros: number
    url?: string
    vendor_id?: string
    budget_item_id?: string
    assignee?: Assignee
    status: ShoppingStatus
    notes?: string
  }) => {
    const payload = {
      wedding_id: weddingId!,
      label: values.label,
      kind: values.kind,
      category: values.category,
      quantity: values.quantity,
      unit_price_cents: Math.round(values.unit_price_euros * 100),
      url: values.url || null,
      vendor_id: values.vendor_id || null,
      budget_item_id: values.budget_item_id || null,
      assignee: values.assignee || null,
      status: values.status,
      notes: values.notes || null,
    }
    if (editItem) {
      await updateItem.mutateAsync({ id: editItem.id, wedding_id: weddingId!, updates: payload })
    } else {
      await createItem.mutateAsync(payload)
    }
    setEditItem(null)
  }

  const exportCsv = () => {
    const rows = [
      ['Catégorie', 'Article', 'Type', 'Qté', 'Prix unitaire', 'Total', 'Fournisseur', 'Responsable', 'Statut', 'Lien'],
      ...filteredItems.map((i) => [
        SHOPPING_CATEGORY_LABELS[i.category],
        i.label,
        i.kind === 'buy' ? 'Achat' : 'Location',
        String(i.quantity),
        (i.unit_price_cents / 100).toFixed(2),
        ((i.unit_price_cents * i.quantity) / 100).toFixed(2),
        i.vendor_name ?? '',
        i.assignee ?? '',
        SHOPPING_STATUS_LABELS[i.status],
        i.url ?? '',
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(';')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `achats-mariage-${activeTab}.csv`
    a.click()
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="font-serif text-3xl font-semibold text-gray-900">Achats & Locations</h1>
          <div className="flex gap-4 mt-1 text-sm text-gray-500">
            <span>Achats : <strong className="text-terracotta">{formatEuros(totals.buy)}</strong></span>
            <span>Locations : <strong className="text-olive">{formatEuros(totals.rent)}</strong></span>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={exportCsv} className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
            <Download size={15} />
            Export CSV
          </button>
          <button
            onClick={() => { setEditItem(null); setModalOpen(true) }}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus size={16} />
            Ajouter
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-white border border-gray-200 rounded-xl p-1 w-fit">
        <button
          onClick={() => setActiveTab('buy')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
            activeTab === 'buy'
              ? 'bg-terracotta text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-800'
          )}
        >
          <ShoppingBag size={15} />
          Achats
          <span className={clsx('text-xs px-1.5 py-0.5 rounded-full', activeTab === 'buy' ? 'bg-white/20' : 'bg-gray-100 text-gray-500')}>
            {allItems.filter((i) => i.kind === 'buy').length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('rent')}
          className={clsx(
            'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
            activeTab === 'rent'
              ? 'bg-olive text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-800'
          )}
        >
          <Layers size={15} />
          Locations
          <span className={clsx('text-xs px-1.5 py-0.5 rounded-full', activeTab === 'rent' ? 'bg-white/20' : 'bg-gray-100 text-gray-500')}>
            {allItems.filter((i) => i.kind === 'rent').length}
          </span>
        </button>
      </div>

      {/* Filters */}
      <div className="card py-3 px-4 flex flex-wrap gap-4 items-center">
        {/* Category filter */}
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setFilterCategory('all')}
            className={clsx(
              'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
              filterCategory === 'all'
                ? 'bg-olive text-white border-olive'
                : 'bg-white text-gray-600 border-gray-200 hover:border-olive/40'
            )}
          >
            Toutes
          </button>
          {ALL_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setFilterCategory(c)}
              className={clsx(
                'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
                filterCategory === c
                  ? 'bg-olive text-white border-olive'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-olive/40'
              )}
            >
              {SHOPPING_CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-gray-200" />

        {/* Status filter */}
        <div className="flex gap-1">
          <button
            onClick={() => setFilterStatus('all')}
            className={clsx(
              'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
              filterStatus === 'all'
                ? 'bg-terracotta text-white border-terracotta'
                : 'bg-white text-gray-600 border-gray-200 hover:border-terracotta/40'
            )}
          >
            Tous
          </button>
          {ALL_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={clsx(
                'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
                filterStatus === s
                  ? 'bg-terracotta text-white border-terracotta'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-terracotta/40'
              )}
            >
              {SHOPPING_STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-olive border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <ShoppingBag size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Aucun article trouvé</p>
            <button onClick={() => { setEditItem(null); setModalOpen(true) }} className="mt-4 btn-primary text-sm">
              Ajouter un article
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  {[
                    { key: 'category' as SortKey, label: 'Catégorie' },
                    { key: 'label' as SortKey, label: 'Article' },
                    { key: 'quantity' as SortKey, label: 'Qté' },
                    { key: 'unit_price_cents' as SortKey, label: 'Prix unit.' },
                    { key: null, label: 'Total' },
                    { key: null, label: 'Fournisseur' },
                    { key: null, label: 'Responsable' },
                    { key: 'status' as SortKey, label: 'Statut' },
                    { key: null, label: 'Lien' },
                    { key: null, label: '' },
                  ].map((col, i) => (
                    <th
                      key={i}
                      className={clsx(
                        'px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap',
                        col.key && 'cursor-pointer hover:text-gray-700'
                      )}
                      onClick={() => col.key && handleSort(col.key)}
                    >
                      <span className="flex items-center gap-1">
                        {col.label}
                        {col.key && <SortIcon col={col.key} />}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
                    <td className="px-4 py-3">
                      <span className="text-xs bg-olive-100 text-olive-700 px-2 py-0.5 rounded-full">
                        {SHOPPING_CATEGORY_LABELS[item.category]}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800 max-w-[200px] truncate">
                      {item.label}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{item.quantity}</td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {formatEuros(item.unit_price_cents)}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800 whitespace-nowrap">
                      {formatEuros(item.unit_price_cents * item.quantity)}
                    </td>
                    <td className="px-4 py-3">
                      {item.vendor_name ? (
                        <span className="text-gray-700 text-xs">{item.vendor_name}</span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {item.assignee
                        ? item.assignee === 'matthieu'
                          ? 'Matthieu'
                          : item.assignee === 'stephanie'
                          ? 'Stéphanie'
                          : 'Tous les deux'
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleQuickStatus(item)}
                        className={clsx(
                          'badge text-xs cursor-pointer hover:opacity-80 transition-opacity',
                          SHOPPING_STATUS_COLORS[item.status]
                        )}
                        title="Changer le statut"
                      >
                        {SHOPPING_STATUS_LABELS[item.status]}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {item.url ? (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-olive hover:text-olive-600 inline-flex items-center gap-1 text-xs"
                        >
                          <ExternalLink size={13} />
                          Voir
                        </a>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => { setEditItem(item); setModalOpen(true) }}
                          className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              {/* Totals footer */}
              <tfoot>
                <tr className="border-t-2 border-gray-200 bg-gray-50/80">
                  <td className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase" colSpan={3}>
                    Total {activeTab === 'buy' ? 'Achats' : 'Locations'}
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-800">
                    {/* unit avg */}
                  </td>
                  <td className="px-4 py-3 font-bold text-gray-900 whitespace-nowrap">
                    {formatEuros(
                      filteredItems
                        .filter((i) => i.status !== 'cancelled')
                        .reduce((s, i) => s + i.unit_price_cents * i.quantity, 0)
                    )}
                  </td>
                  <td colSpan={5} className="px-4 py-3 text-xs text-gray-400">
                    {filteredItems.filter((i) => i.status !== 'cancelled').length} article{filteredItems.filter((i) => i.status !== 'cancelled').length !== 1 ? 's' : ''} (hors annulés)
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Grand total summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card bg-terracotta-50 border-terracotta-100">
          <p className="text-xs font-semibold text-terracotta-600 uppercase tracking-wide mb-1">Total Achats</p>
          <p className="text-2xl font-bold text-terracotta-700">{formatEuros(totals.buy)}</p>
        </div>
        <div className="card bg-olive-50 border-olive-100">
          <p className="text-xs font-semibold text-olive-600 uppercase tracking-wide mb-1">Total Locations</p>
          <p className="text-2xl font-bold text-olive-700">{formatEuros(totals.rent)}</p>
        </div>
      </div>

      {/* Modal */}
      <ShoppingItemModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditItem(null) }}
        onSubmit={handleSubmit}
        initialValues={editItem ?? undefined}
        vendors={vendors}
        budgetItems={budgetItems}
        mode={editItem ? 'edit' : 'create'}
      />
    </div>
  )
}
