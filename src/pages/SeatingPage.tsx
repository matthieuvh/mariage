// @ts-nocheck
import { useState } from 'react'
import { LayoutGrid, List } from 'lucide-react'
import { clsx } from 'clsx'
import {
  useSeatingTables,
  useSeatingAssignments,
  useSeatingGuests,
  useCreateTable,
  useUpdateTable,
  useDeleteTable,
  useAssignGuest,
  useUnassignGuest,
} from '../components/seating/useSeating'
import TableModal from '../components/seating/TableModal'
import TablesSidebar from '../components/seating/TablesSidebar'
import GuestAssignmentPanel from '../components/seating/GuestAssignmentPanel'
import VisualPlan from '../components/seating/VisualPlan'
import type { SeatingTable } from '../types'

type View = 'visuel' | 'liste'

export default function SeatingPage() {
  const [view, setView] = useState<View>('visuel')
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingTable, setEditingTable] = useState<SeatingTable | null>(null)

  const { data: tables = [], isLoading: loadingTables } = useSeatingTables()
  const { data: assignments = [] } = useSeatingAssignments()
  const { data: guests = [] } = useSeatingGuests()

  const createTable = useCreateTable()
  const updateTable = useUpdateTable()
  const deleteTable = useDeleteTable()
  const assignGuest = useAssignGuest()
  const unassignGuest = useUnassignGuest()

  const handleSaveTable = async (values: { name: string; capacity: number; shape: SeatingTable['shape'] }) => {
    if (editingTable) {
      await updateTable.mutateAsync({ id: editingTable.id, ...values })
    } else {
      await createTable.mutateAsync(values)
    }
    setShowModal(false)
    setEditingTable(null)
  }

  const handleEditTable = (table: SeatingTable) => {
    setEditingTable(table)
    setShowModal(true)
  }

  const handleDeleteTable = (table: SeatingTable) => {
    deleteTable.mutate(table.id)
    if (selectedTableId === table.id) setSelectedTableId(null)
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white shrink-0">
        <div>
          <h1 className="font-serif text-2xl font-bold text-gray-900">Plan de table</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {tables.length} table{tables.length !== 1 ? 's' : ''} · {assignments.length} invité{assignments.length !== 1 ? 's' : ''} placé{assignments.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setView('visuel')}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 text-sm transition-colors',
                view === 'visuel' ? 'bg-olive text-white' : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              <LayoutGrid size={15} />
              Plan visuel
            </button>
            <button
              onClick={() => setView('liste')}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 text-sm transition-colors border-l border-gray-200',
                view === 'liste' ? 'bg-olive text-white' : 'text-gray-600 hover:bg-gray-50'
              )}
            >
              <List size={15} />
              Vue liste
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      {loadingTables ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-olive border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <TablesSidebar
            tables={tables}
            assignments={assignments}
            selectedTableId={selectedTableId}
            onSelectTable={setSelectedTableId}
            onAddTable={() => { setEditingTable(null); setShowModal(true) }}
            onEditTable={handleEditTable}
            onDeleteTable={handleDeleteTable}
          />

          {/* Main area */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {view === 'visuel' ? (
              <VisualPlan
                tables={tables}
                assignments={assignments}
                selectedTableId={selectedTableId}
                onSelectTable={setSelectedTableId}
              />
            ) : (
              <GuestAssignmentPanel
                tables={tables}
                assignments={assignments}
                guests={guests}
                selectedTableId={selectedTableId}
                onAssign={(guestId, tableId) => assignGuest.mutate({ guestId, tableId })}
                onUnassign={guestId => unassignGuest.mutate(guestId)}
                isAssigning={assignGuest.isPending}
                isUnassigning={unassignGuest.isPending}
              />
            )}
          </div>
        </div>
      )}

      {/* Table modal */}
      {showModal && (
        <TableModal
          table={editingTable}
          onSave={handleSaveTable}
          onClose={() => { setShowModal(false); setEditingTable(null) }}
          isLoading={createTable.isPending || updateTable.isPending}
        />
      )}
    </div>
  )
}
