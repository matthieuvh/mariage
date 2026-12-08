import { useState } from 'react'
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  parseISO,
  addMonths,
  subMonths,
  isToday,
} from 'date-fns'
import { fr } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { clsx } from 'clsx'
import type { Task } from './planningTypes'
import { PRIORITY_DOT_COLORS, STATUS_LABELS, PRIORITY_LABELS } from './planningTypes'

interface CalendarViewProps {
  tasks: Task[]
}

export default function CalendarView({ tasks }: CalendarViewProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: calStart, end: calEnd })

  const tasksForDay = (day: Date) =>
    tasks.filter(
      (t) => t.due_at && isSameDay(parseISO(t.due_at), day)
    )

  const selectedDayTasks = selectedDay ? tasksForDay(selectedDay) : []

  const weekDays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

  return (
    <div className="card">
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeft size={18} className="text-gray-600" />
        </button>
        <h2 className="text-lg font-semibold capitalize text-gray-900">
          {format(currentMonth, 'MMMM yyyy', { locale: fr })}
        </h2>
        <button
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronRight size={18} className="text-gray-600" />
        </button>
      </div>

      {/* Week day headers */}
      <div className="grid grid-cols-7 mb-2">
        {weekDays.map((d) => (
          <div key={d} className="text-center text-xs font-semibold text-gray-400 py-2">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-px bg-gray-100 rounded-xl overflow-hidden border border-gray-100">
        {days.map((day) => {
          const dayTasks = tasksForDay(day)
          const inMonth = isSameMonth(day, currentMonth)
          const today = isToday(day)
          const selected = selectedDay && isSameDay(day, selectedDay)

          return (
            <div
              key={day.toISOString()}
              onClick={() => setSelectedDay(isSameDay(day, selectedDay ?? new Date(0)) ? null : day)}
              className={clsx(
                'bg-white min-h-[80px] p-1.5 cursor-pointer transition-colors hover:bg-ecru/50',
                !inMonth && 'bg-gray-50/50',
                selected && 'bg-olive/5 ring-2 ring-inset ring-olive/30'
              )}
            >
              <div
                className={clsx(
                  'w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium mb-1',
                  today && 'bg-terracotta text-white',
                  !today && inMonth && 'text-gray-700',
                  !today && !inMonth && 'text-gray-300'
                )}
              >
                {format(day, 'd')}
              </div>
              <div className="space-y-0.5">
                {dayTasks.slice(0, 3).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center gap-1 text-xs leading-tight"
                    title={t.title}
                  >
                    <span
                      className={clsx('w-1.5 h-1.5 rounded-full shrink-0', PRIORITY_DOT_COLORS[t.priority])}
                    />
                    <span className="truncate text-gray-600">{t.title}</span>
                  </div>
                ))}
                {dayTasks.length > 3 && (
                  <div className="text-xs text-gray-400">+{dayTasks.length - 3}</div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Selected day panel */}
      {selectedDay && selectedDayTasks.length > 0 && (
        <div className="mt-4 bg-ecru/50 rounded-xl p-4 border border-olive/10">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-800">
              {format(selectedDay, "EEEE d MMMM", { locale: fr })}
            </h3>
            <button
              onClick={() => setSelectedDay(null)}
              className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X size={16} className="text-gray-500" />
            </button>
          </div>
          <div className="space-y-2">
            {selectedDayTasks.map((t) => (
              <div key={t.id} className="bg-white rounded-lg p-3 border border-gray-100 flex items-start gap-3">
                <span className={clsx('w-2 h-2 rounded-full mt-1 shrink-0', PRIORITY_DOT_COLORS[t.priority])} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800">{t.title}</p>
                  {t.description && (
                    <p className="text-xs text-gray-500 mt-0.5 truncate">{t.description}</p>
                  )}
                </div>
                <div className="shrink-0 flex flex-col items-end gap-1">
                  <span className="text-xs text-gray-400">{PRIORITY_LABELS[t.priority]}</span>
                  <span className="text-xs text-gray-500">{STATUS_LABELS[t.status]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {selectedDay && selectedDayTasks.length === 0 && (
        <div className="mt-4 text-center py-6 text-gray-400 text-sm">
          Aucune tâche pour le {format(selectedDay, "d MMMM", { locale: fr })}
        </div>
      )}
    </div>
  )
}
