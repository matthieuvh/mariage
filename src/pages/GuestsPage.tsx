// @ts-nocheck — custom mapping from DB guest schema
import { useState, useMemo, useRef } from 'react'
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  Upload,
  Users,
  CheckSquare,
  Square,
  AlertTriangle,
} from 'lucide-react'
import { clsx } from 'clsx'
import {
  useWeddingId,
  useGuests,
  useCreateGuest,
  useUpdateGuest,
  useDeleteGuest,
  useBulkUpdateRsvp,
  useBulkInsertGuests,
} from '../components/guests/useGuests'
import GuestModal from '../components/guests/GuestModal'
import DietaryModal from '../components/guests/DietaryModal'
import CsvImportModal from '../components/guests/CsvImportModal'
import type { Guest, RsvpStatus } from '../components/guests/guestTypes'
import {
  RSVP_LABELS,
  RSVP_COLORS,
  AGE_GROUP_LABELS,
  ALL_RSVP_STATUSES,
} from '../components/guests/guestTypes'
import type { CreateGuestInput } from '../components/guests/useGuests'

export default function GuestsPage() {
  const [search, setSearch] = useState('')
  const [filterRsvp, setFilterRsvp] = useState<RsvpStatus | 'all'>('all')
  const [filterHousehold, setFilterHousehold] = useState('')
  const [guestModalOpen, setGuestModalOpen] = useState(false)
  const [editGuest, setEditGuest] = useState<Guest | null>(null)
  const [dietaryGuest, setDietaryGuest] = useState<Guest | null>(null)
  const [csvImportOpen, setCsvImportOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkRsvp, setBulkRsvp] = useState<RsvpStatus>('confirmed')

  const { data: weddingId } = useWeddingId()
  const { data: allGuests = [], isLoading } = useGuests(weddingId)
  const createGuest = useCreateGuest()
  const updateGuest = useUpdateGuest()
  const deleteGuest = useDeleteGuest()
  const bulkUpdate = useBulkUpdateRsvp()
  const bulkInsert = useBulkInsertGuests()

  // Summary stats
  const stats = useMemo(() => ({
    total: allGuests.length,
    confirmed: allGuests.filter((g) => g.rsvp === 'confirmed').length,
    pending: allGuests.filter((g) => g.rsvp === 'pending').length,
    declined: allGuests.filter((g) => g.rsvp === 'declined').length,
    maybe: allGuests.filter((g) => g.rsvp === 'maybe').length,
    children: allGuests.filter((g) => g.age_group === 'child').length,
  }), [allGuests])

  // Households list
  const households = useMemo(() => {
    const set = new Set<string>()
    allGuests.forEach((g) => { if (g.household) set.add(g.household) })
    return Array.from(set).sort()
  }, [allGuests])

  // Filtered guests
  const filteredGuests = useMemo(() => {
    return allGuests.filter((g) => {
      if (filterRsvp !== 'all' && g.rsvp !== filterRsvp) return false
      if (filterHousehold && g.household !== filterHousehold) return false
      if (search) {
        const q = search.toLowerCase()
        if (!g.name.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [allGuests, filterRsvp, filterHousehold, search])

  const handleDelete = async (guest: Guest) => {
    const msg = `Supprimer ${guest.name} ?`
    if (!confirm(msg)) return
    await deleteGuest.mutateAsync({ id: guest.id, wedding_id: weddingId! })
    setSelectedIds((prev) => { const next = new Set(prev); next.delete(guest.id); return next })
  }

  const handleSubmitGuest = async (values: {
    name: string
    household?: string
    age_group: 'adult' | 'child'
    rsvp: RsvpStatus
    dietary_notes?: string
    notes?: string
  }) => {
    const payload = {
      wedding_id: weddingId!,
      name: values.name,
      household: values.household || null,
      age_group: values.age_group,
      rsvp: values.rsvp,
      dietary_notes: values.dietary_notes || null,
      notes: values.notes || null,
    }
    if (editGuest) {
      await updateGuest.mutateAsync({ id: editGuest.id, wedding_id: weddingId!, updates: payload })
    } else {
      await createGuest.mutateAsync(payload)
    }
    setEditGuest(null)
  }

  const handleBulkRsvp = async () => {
    if (selectedIds.size === 0) return
    await bulkUpdate.mutateAsync({
      ids: Array.from(selectedIds),
      rsvp: bulkRsvp,
      wedding_id: weddingId!,
    })
    setSelectedIds(new Set())
  }

  const handleImport = async (guests: Omit<CreateGuestInput, 'wedding_id'>[]) => {
    await bulkInsert.mutateAsync({ guests, wedding_id: weddingId! })
  }

  const handleExportCsv = () => {
    const rows = [
      ['Nom', 'Foyer', 'Type', 'RSVP'],
      ...allGuests.map((g) => [
        g.name,
        g.household ?? '',
        g.age_group === 'adult' ? 'adulte' : 'enfant',
        RSVP_LABELS[g.rsvp],
      ]),
    ]
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'invites-mariage.csv'
    a.click()
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredGuests.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredGuests.map((g) => g.id)))
    }
  }

  const allSelected = filteredGuests.length > 0 && selectedIds.size === filteredGuests.length

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="font-serif text-3xl font-semibold text-gray-900">Invités</h1>
          <p className="text-sm text-gray-500 mt-1">
            Liste des invités au mariage
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCsvImportOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            <Upload size={15} />
            Importer
          </button>
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
          >
            <Download size={15} />
            Exporter
          </button>
          <button
            onClick={() => { setEditGuest(null); setGuestModalOpen(true) }}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus size={16} />
            Ajouter
          </button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total', value: stats.total, color: 'text-gray-900', bg: 'bg-white' },
          { label: 'Confirmés', value: stats.confirmed, color: 'text-green-700', bg: 'bg-green-50' },
          { label: 'En attente', value: stats.pending, color: 'text-gray-600', bg: 'bg-gray-50' },
          { label: 'Refusés', value: stats.declined, color: 'text-red-700', bg: 'bg-red-50' },
          { label: 'Peut-être', value: stats.maybe, color: 'text-citron-700', bg: 'bg-citron-50' },
          { label: 'Enfants', value: stats.children, color: 'text-blue-700', bg: 'bg-blue-50' },
        ].map((s) => (
          <div key={s.label} className={clsx('rounded-xl p-4 border border-gray-100', s.bg)}>
            <p className={clsx('text-2xl font-bold', s.color)}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card py-3 px-4 flex flex-wrap gap-4 items-center">
        {/* Search */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-1.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-olive/50 focus:border-olive w-48"
            placeholder="Rechercher…"
          />
        </div>

        {/* RSVP filter */}
        <div className="flex gap-1">
          <button
            onClick={() => setFilterRsvp('all')}
            className={clsx(
              'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
              filterRsvp === 'all'
                ? 'bg-olive text-white border-olive'
                : 'bg-white text-gray-600 border-gray-200 hover:border-olive/40'
            )}
          >
            Tous
          </button>
          {ALL_RSVP_STATUSES.map((r) => (
            <button
              key={r}
              onClick={() => setFilterRsvp(r)}
              className={clsx(
                'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
                filterRsvp === r
                  ? 'bg-olive text-white border-olive'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-olive/40'
              )}
            >
              {RSVP_LABELS[r]}
            </button>
          ))}
        </div>

        {/* Household filter */}
        {households.length > 0 && (
          <select
            value={filterHousehold}
            onChange={(e) => setFilterHousehold(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-olive/50 focus:border-olive"
          >
            <option value="">Tous les foyers</option>
            {households.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        )}
      </div>

      {/* Bulk actions */}
      {selectedIds.size > 0 && (
        <div className="bg-olive-50 border border-olive-100 rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-olive-800">
            {selectedIds.size} invité{selectedIds.size !== 1 ? 's' : ''} sélectionné{selectedIds.size !== 1 ? 's' : ''}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-sm text-olive-700">Changer RSVP en</span>
            <select
              value={bulkRsvp}
              onChange={(e) => setBulkRsvp(e.target.value as RsvpStatus)}
              className="text-sm border border-olive-200 rounded-lg px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-olive/50"
            >
              {ALL_RSVP_STATUSES.map((r) => (
                <option key={r} value={r}>{RSVP_LABELS[r]}</option>
              ))}
            </select>
            <button
              onClick={handleBulkRsvp}
              disabled={bulkUpdate.isPending}
              className="btn-secondary text-sm disabled:opacity-50"
            >
              {bulkUpdate.isPending ? '…' : 'Appliquer'}
            </button>
          </div>
          <button
            onClick={() => setSelectedIds(new Set())}
            className="ml-auto text-xs text-olive-600 hover:text-olive-800"
          >
            Désélectionner tout
          </button>
        </div>
      )}

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-olive border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Users size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">Aucun invité trouvé</p>
            <button
              onClick={() => { setEditGuest(null); setGuestModalOpen(true) }}
              className="mt-4 btn-primary text-sm"
            >
              Ajouter un invité
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="px-4 py-3 w-10">
                    <button onClick={toggleSelectAll} className="text-gray-400 hover:text-olive transition-colors">
                      {allSelected ? (
                        <CheckSquare size={16} className="text-olive" />
                      ) : (
                        <Square size={16} />
                      )}
                    </button>
                  </th>
                  {['Nom', 'Foyer', 'Type', 'RSVP', 'Allergies', 'Notes', ''].map((h, i) => (
                    <th key={i} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredGuests.map((guest) => (
                  <tr
                    key={guest.id}
                    className={clsx(
                      'hover:bg-gray-50/50 transition-colors group',
                      selectedIds.has(guest.id) && 'bg-olive/5'
                    )}
                  >
                    {/* Select */}
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleSelect(guest.id)}
                        className="text-gray-400 hover:text-olive transition-colors"
                      >
                        {selectedIds.has(guest.id) ? (
                          <CheckSquare size={16} className="text-olive" />
                        ) : (
                          <Square size={16} />
                        )}
                      </button>
                    </td>

                    {/* Name */}
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">
                        {guest.name}
                      </p>
                    </td>

                    {/* Household */}
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {guest.household ?? '—'}
                    </td>

                    {/* Age group */}
                    <td className="px-4 py-3">
                      <span className={clsx(
                        'badge text-xs',
                        guest.age_group === 'child'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-600'
                      )}>
                        {AGE_GROUP_LABELS[guest.age_group]}
                      </span>
                    </td>

                    {/* RSVP */}
                    <td className="px-4 py-3">
                      <span className={clsx('badge text-xs', RSVP_COLORS[guest.rsvp])}>
                        {RSVP_LABELS[guest.rsvp]}
                      </span>
                    </td>

                    {/* Dietary (masked) */}
                    <td className="px-4 py-3">
                      {guest.dietary_notes ? (
                        <button
                          onClick={() => setDietaryGuest(guest)}
                          className="flex items-center gap-1 text-xs text-amber-600 hover:text-amber-800 transition-colors"
                        >
                          <AlertTriangle size={12} />
                          Voir
                        </button>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>

                    {/* Notes */}
                    <td className="px-4 py-3 max-w-[160px]">
                      {guest.notes ? (
                        <span className="text-xs text-gray-500 truncate block" title={guest.notes}>
                          {guest.notes}
                        </span>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => { setEditGuest(guest); setGuestModalOpen(true) }}
                          className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => handleDelete(guest)}
                          className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              {/* Footer */}
              <tfoot>
                <tr className="border-t-2 border-gray-200 bg-gray-50/80">
                  <td colSpan={2} className="px-4 py-3 text-xs font-semibold text-gray-500">
                    {filteredGuests.length} invité{filteredGuests.length !== 1 ? 's' : ''}
                    {filteredGuests.length !== allGuests.length && ` (sur ${allGuests.length})`}
                  </td>
                  <td colSpan={6} className="px-4 py-3 text-xs text-gray-400">
                    {filteredGuests.filter((g) => g.rsvp === 'confirmed').length} confirmé{filteredGuests.filter((g) => g.rsvp === 'confirmed').length !== 1 ? 's' : ''}
                    {' · '}
                    {filteredGuests.filter((g) => g.age_group === 'child').length} enfant{filteredGuests.filter((g) => g.age_group === 'child').length !== 1 ? 's' : ''}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <GuestModal
        open={guestModalOpen}
        onClose={() => { setGuestModalOpen(false); setEditGuest(null) }}
        onSubmit={handleSubmitGuest}
        initialValues={editGuest ?? undefined}
        mode={editGuest ? 'edit' : 'create'}
      />

      <DietaryModal
        guest={dietaryGuest}
        onClose={() => setDietaryGuest(null)}
      />

      <CsvImportModal
        open={csvImportOpen}
        onClose={() => setCsvImportOpen(false)}
        onConfirm={handleImport}
      />
    </div>
  )
}
