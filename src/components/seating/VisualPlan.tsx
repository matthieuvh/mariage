// @ts-nocheck
import { useState } from 'react'
import { clsx } from 'clsx'
import { Info } from 'lucide-react'
import type { SeatingTableRow, SeatingAssignmentRow } from './useSeating'

interface VisualPlanProps {
  tables: SeatingTableRow[]
  assignments: SeatingAssignmentRow[]
  selectedTableId: string | null
  onSelectTable: (id: string | null) => void
}

const COLOR_FILLS = ['#747D50','#C17950','#E8C449','#60a5fa','#a78bfa','#f472b6']

function getTableDimensions(table: SeatingTableRow) {
  // orientation horizontal = wide table, vertical = narrow table
  if (table.orientation === 'vertical') return { w: 70, h: 150, rx: 6 }
  return { w: 150, h: 70, rx: 6 }
}

export default function VisualPlan({ tables, assignments, selectedTableId, onSelectTable }: VisualPlanProps) {
  const [gardenWidth, setGardenWidth] = useState('')
  const [gardenLength, setGardenLength] = useState('')

  const getCount = (tableId: string) => assignments.filter(a => a.table_id === tableId).length

  const COLS = 3
  const CELL_W = 220
  const CELL_H = 160
  const PAD = 30

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Info banner */}
      <div className="flex items-start gap-2 px-4 py-2.5 bg-citron/10 border-b border-citron/20 text-xs text-gray-600">
        <Info size={13} className="shrink-0 text-citron-600 mt-0.5" />
        <span>
          <strong>Dimensions indicatives :</strong> Prévoir 15–17,5 m par tablée de 50 personnes (60–70 cm/personne, 2 côtés).
          Pour les tables rondes, compter environ 60 cm de diamètre par couvert.
        </span>
      </div>

      {/* SVG Plan */}
      <div className="flex-1 overflow-auto bg-ecru/30 p-4">
        {tables.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            Créez des tables pour visualiser le plan
          </div>
        ) : (
          <svg
            width={Math.max(COLS * CELL_W + PAD * 2, 500)}
            height={Math.ceil(tables.length / COLS) * CELL_H + PAD * 2}
          >
            {tables.map((table, i) => {
              const col = i % COLS
              const row = Math.floor(i / COLS)
              const cx = PAD + col * CELL_W + CELL_W / 2
              const cy = PAD + row * CELL_H + CELL_H / 2
              const { w, h, rx } = getTableDimensions(table)
              const count = getCount(table.id)
              const isOver = count > table.capacity
              const isSelected = selectedTableId === table.id
              const colorIdx = i % COLOR_FILLS.length

              return (
                <g
                  key={table.id}
                  onClick={() => onSelectTable(isSelected ? null : table.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <rect
                    x={cx - w / 2}
                    y={cy - h / 2}
                    width={w}
                    height={h}
                    rx={rx}
                    fill={isSelected ? '#747D50' : isOver ? '#fef2f2' : '#ffffff'}
                    stroke={isSelected ? '#747D50' : isOver ? '#fca5a5' : '#d1d5db'}
                    strokeWidth={isSelected ? 2 : 1.5}
                  />

                  <text
                    x={cx}
                    y={cy - 8}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={600}
                    fill={isSelected ? 'white' : '#374151'}
                  >
                    {table.name}
                  </text>

                  <g>
                    <rect
                      x={cx - 24}
                      y={cy + 4}
                      width={48}
                      height={18}
                      rx={9}
                      fill={isSelected ? 'rgba(255,255,255,0.25)' : isOver ? '#fef2f2' : '#f3f4f6'}
                      stroke={isSelected ? 'rgba(255,255,255,0.4)' : isOver ? '#fca5a5' : '#e5e7eb'}
                      strokeWidth={1}
                    />
                    <text
                      x={cx}
                      y={cy + 17}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={500}
                      fill={isSelected ? 'white' : isOver ? '#ef4444' : '#6b7280'}
                    >
                      {count}/{table.capacity}
                    </text>
                  </g>

                  <circle
                    cx={cx - w / 2 + 10}
                    cy={cy - h / 2 + 10}
                    r={4}
                    fill={COLOR_FILLS[colorIdx]}
                    opacity={0.7}
                  />
                </g>
              )
            })}
          </svg>
        )}
      </div>

      {/* Garden dimensions reference */}
      <div className="border-t border-gray-100 px-4 py-3 bg-white">
        <p className="text-xs font-medium text-gray-600 mb-2">
          Dimensions du jardin (référence — éditeur avancé prévu en V2)
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-1.5 text-xs text-gray-500">
            Largeur (m)
            <input
              type="number"
              value={gardenWidth}
              onChange={e => setGardenWidth(e.target.value)}
              placeholder="ex. 40"
              className="w-20 border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-olive/40"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-gray-500">
            Longueur (m)
            <input
              type="number"
              value={gardenLength}
              onChange={e => setGardenLength(e.target.value)}
              placeholder="ex. 60"
              className="w-20 border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-olive/40"
            />
          </label>
          {gardenWidth && gardenLength && (
            <span className="text-xs text-olive font-medium">
              Surface totale : {(parseFloat(gardenWidth) * parseFloat(gardenLength)).toFixed(0)} m²
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
