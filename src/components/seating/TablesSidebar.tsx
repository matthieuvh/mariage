// @ts-nocheck
import { useState } from 'react'
import { Plus, Edit2, Trash2, AlertTriangle, Users } from 'lucide-react'
import { clsx } from 'clsx'
import type { SeatingTableRow, SeatingAssignmentRow } from './useSeating'

interface TablesSidebarProps {
  tables: SeatingTableRow[]
  assignments: SeatingAssignmentRow[]
  selectedTableId: string | null
  onSelectTable: (id: string | null) => void
  onAddTable: () => void
  onEditTable: (table: SeatingTableRow) => void
  onDeleteTable: (table: SeatingTableRow) => void
}

export default function TablesSidebar({
  tables,
  assignments,
  selectedTableId,
  onSelectTable,
  onAddTable,
  onEditTable,
  onDeleteTable,
}: TablesSidebarProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const getCount = (tableId: string) => assignments.filter(a => a.table_id === tableId).length

  const handleDeleteClick = (table: SeatingTableRow) => {
    const count = getCount(table.id)
    if (count > 0) {
      setConfirmDeleteId(table.id)
    } else {
      onDeleteTable(table)
    }
  }

  return (
    <div className="w-64 shrink-0 flex flex-col bg-white border-r border-gray-100 h-full overflow-y-auto">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h2 className="text-sm font-semibold text-gray-700">Tables ({tables.length})</h2>
        <button
          onClick={onAddTable}
          className="flex items-center gap-1 text-xs text-olive hover:text-olive-700 font-medium transition-colors"
        >
          <Plus size={14} />
          Ajouter
        </button>
      </div>

      <div className="flex-1 p-2 space-y-1">
        {tables.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-6">Aucune table créée</p>
        )}
        {tables.map(table => {
          const count = getCount(table.id)
          const remaining = table.capacity - count
          const isOver = remaining < 0
          const isSelected = selectedTableId === table.id

          return (
            <div key={table.id}>
              <button
                onClick={() => onSelectTable(isSelected ? null : table.id)}
                className={clsx(
                  'w-full text-left rounded-lg px-3 py-2.5 transition-all group relative',
                  isSelected
                    ? 'bg-olive text-white shadow-sm'
                    : 'hover:bg-olive/5 text-gray-700'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className={clsx('text-sm font-medium truncate', isSelected ? 'text-white' : 'text-gray-800')}>
                      {table.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={clsx('text-xs flex items-center gap-1', isSelected ? 'text-white/80' : 'text-gray-500')}>
                        <Users size={11} />
                        {count}/{table.capacity}
                      </span>
                      {isOver ? (
                        <span className="text-xs text-red-500 font-medium flex items-center gap-0.5">
                          <AlertTriangle size={11} />
                          +{Math.abs(remaining)}
                        </span>
                      ) : (
                        <span className={clsx('text-xs', isSelected ? 'text-white/70' : 'text-gray-400')}>
                          {remaining} libre{remaining !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={clsx(
                    'flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0',
                    isSelected && 'opacity-100'
                  )}>
                    <button
                      onClick={e => { e.stopPropagation(); onEditTable(table) }}
                      className={clsx('p-1 rounded hover:bg-black/10 transition-colors', isSelected ? 'text-white' : 'text-gray-400')}
                      title="Modifier"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); handleDeleteClick(table) }}
                      className={clsx('p-1 rounded hover:bg-black/10 transition-colors', isSelected ? 'text-red-200' : 'text-gray-400 hover:text-red-500')}
                      title="Supprimer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </button>

              {confirmDeleteId === table.id && (
                <div className="mx-2 mb-1 p-2.5 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-xs text-red-700 font-medium mb-1">
                    {getCount(table.id)} invité(s) seront désaffectés.
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { onDeleteTable(table); setConfirmDeleteId(null) }}
                      className="text-xs text-white bg-red-500 hover:bg-red-600 px-2 py-1 rounded transition-colors"
                    >
                      Supprimer
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-xs text-gray-600 hover:text-gray-900 px-2 py-1 transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
