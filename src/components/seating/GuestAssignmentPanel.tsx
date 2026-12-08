// @ts-nocheck
import { useState, useMemo } from 'react'
import { Search, X, UserPlus, AlertCircle } from 'lucide-react'
import { clsx } from 'clsx'
import type { SeatingTableRow, SeatingAssignmentRow, GuestSlim } from './useSeating'

interface GuestAssignmentPanelProps {
  tables: SeatingTableRow[]
  assignments: SeatingAssignmentRow[]
  guests: GuestSlim[]
  selectedTableId: string | null
  onAssign: (guestId: string, tableId: string) => void
  onUnassign: (guestId: string) => void
  isAssigning?: boolean
  isUnassigning?: boolean
}

export default function GuestAssignmentPanel({
  tables,
  assignments,
  guests,
  selectedTableId,
  onAssign,
  onUnassign,
  isAssigning,
  isUnassigning,
}: GuestAssignmentPanelProps) {
  const [search, setSearch] = useState('')
  const [groupFilter, setGroupFilter] = useState('')
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null)
  const [targetTableId, setTargetTableId] = useState<string>(selectedTableId ?? '')
  const [assignError, setAssignError] = useState<string | null>(null)

  const effectiveTargetTable = selectedTableId ?? targetTableId

  const assignmentMap = useMemo(() => {
    const m: Record<string, string> = {}
    assignments.forEach(a => { m[a.guest_id] = a.table_id })
    return m
  }, [assignments])

  const groups = useMemo(() => {
    const s = new Set(guests.map(g => g.household).filter(Boolean) as string[])
    return Array.from(s).sort()
  }, [guests])

  const unassignedGuests = useMemo(() =>
    guests.filter(g => !assignmentMap[g.id]),
    [guests, assignmentMap]
  )

  const filteredUnassigned = useMemo(() => {
    return unassignedGuests.filter(g => {
      const name = (g.name ?? '').toLowerCase()
      const matchSearch = !search || name.includes(search.toLowerCase())
      const matchGroup = !groupFilter || g.household === groupFilter
      return matchSearch && matchGroup
    })
  }, [unassignedGuests, search, groupFilter])

  const tableGuests = useMemo(() => {
    if (!selectedTableId) return []
    return assignments
      .filter(a => a.table_id === selectedTableId)
      .map(a => guests.find(g => g.id === a.guest_id))
      .filter(Boolean) as GuestSlim[]
  }, [assignments, selectedTableId, guests])

  const handleAssign = () => {
    setAssignError(null)
    if (!selectedGuestId) return
    const tid = effectiveTargetTable
    if (!tid) { setAssignError('Sélectionnez une table cible.'); return }

    const existingTableId = assignmentMap[selectedGuestId]
    if (existingTableId) {
      const existingTable = tables.find(t => t.id === existingTableId)
      setAssignError(`Déjà affecté à "${existingTable?.name ?? 'une table'}".`)
      return
    }

    const targetTable = tables.find(t => t.id === tid)
    if (targetTable) {
      const count = assignments.filter(a => a.table_id === tid).length
      if (count >= targetTable.capacity) {
        setAssignError(`La table "${targetTable.name}" est à capacité maximale (${targetTable.capacity}).`)
      }
    }

    onAssign(selectedGuestId, tid)
    setSelectedGuestId(null)
    setAssignError(null)
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Unassigned guests */}
      <div className="flex-1 overflow-y-auto border-b border-gray-100">
        <div className="px-4 py-3 border-b border-gray-100 bg-ecru/40">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">
            Invités non affectés ({unassignedGuests.length})
          </h3>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-olive/40"
              />
            </div>
            {groups.length > 0 && (
              <select
                value={groupFilter}
                onChange={e => setGroupFilter(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-olive/40"
              >
                <option value="">Tous groupes</option>
                {groups.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            )}
          </div>
        </div>

        <div className="p-2 space-y-0.5">
          {filteredUnassigned.length === 0 && (
            <p className="text-xs text-gray-400 text-center py-4">Aucun invité non affecté</p>
          )}
          {filteredUnassigned.map(g => (
            <button
              key={g.id}
              onClick={() => setSelectedGuestId(prev => prev === g.id ? null : g.id)}
              className={clsx(
                'w-full text-left px-3 py-2 rounded-lg text-sm transition-all',
                selectedGuestId === g.id
                  ? 'bg-olive text-white'
                  : 'hover:bg-olive/5 text-gray-700'
              )}
            >
              <span className="font-medium">{g.name}</span>
              {g.household && (
                <span className={clsx('ml-2 text-xs', selectedGuestId === g.id ? 'text-white/70' : 'text-gray-400')}>
                  {g.household}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Assign action */}
      <div className="px-4 py-3 border-b border-gray-100 bg-white">
        <div className="flex items-center gap-2">
          <select
            value={effectiveTargetTable}
            onChange={e => setTargetTableId(e.target.value)}
            className="flex-1 border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-olive/40"
          >
            <option value="">— Table —</option>
            {tables.map(t => {
              const count = assignments.filter(a => a.table_id === t.id).length
              return (
                <option key={t.id} value={t.id}>
                  {t.name} ({count}/{t.capacity})
                </option>
              )
            })}
          </select>
          <button
            onClick={handleAssign}
            disabled={!selectedGuestId || !effectiveTargetTable || isAssigning}
            className="flex items-center gap-1 px-3 py-1.5 bg-olive text-white text-sm font-medium rounded-lg hover:bg-olive-600 transition-colors disabled:opacity-40"
          >
            <UserPlus size={14} />
            Affecter
          </button>
        </div>
        {assignError && (
          <div className="mt-2 flex items-start gap-1.5 text-xs text-red-600">
            <AlertCircle size={12} className="shrink-0 mt-0.5" />
            <span>{assignError}</span>
          </div>
        )}
        {selectedGuestId && (
          <p className="text-xs text-olive mt-1.5">
            Sélectionné : <strong>{guests.find(g => g.id === selectedGuestId)?.name}</strong>
          </p>
        )}
      </div>

      {/* Selected table guests */}
      {selectedTableId && (
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 py-3 bg-ecru/40 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700">
              {tables.find(t => t.id === selectedTableId)?.name ?? 'Table'} — {tableGuests.length} invité(s)
            </h3>
          </div>
          <div className="p-2 space-y-0.5">
            {tableGuests.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-4">Aucun invité affecté</p>
            )}
            {tableGuests.map(g => (
              <div key={g.id} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 group">
                <span className="text-sm text-gray-700">{g.name}</span>
                <button
                  onClick={() => onUnassign(g.id)}
                  disabled={isUnassigning}
                  className="text-xs text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all flex items-center gap-1"
                >
                  <X size={12} />
                  Retirer
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
