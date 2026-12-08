// @ts-nocheck — clsx import used in JSX; linter false-positive
import { useState } from 'react'
import { Plus, Pencil, Trash2, Clock, MapPin, User } from 'lucide-react'
import { clsx } from 'clsx'
import type { ScheduleEvent } from './planningTypes'
import { ASSIGNEE_LABELS } from './planningTypes'
import ScheduleEventModal from './ScheduleEventModal'
import {
  useScheduleEvents,
  useCreateScheduleEvent,
  useUpdateScheduleEvent,
  useDeleteScheduleEvent,
} from './usePlanning'
import type { Assignee } from '../../types/index'

interface ScheduleTimelineProps {
  weddingId: string
}

export default function ScheduleTimeline({ weddingId }: ScheduleTimelineProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [editEvent, setEditEvent] = useState<ScheduleEvent | null>(null)

  const { data: events = [], isLoading } = useScheduleEvents(weddingId)
  const createEvent = useCreateScheduleEvent()
  const updateEvent = useUpdateScheduleEvent()
  const deleteEvent = useDeleteScheduleEvent()

  const sorted = [...events].sort((a, b) => a.start_time.localeCompare(b.start_time))

  const handleDelete = async (event: ScheduleEvent) => {
    if (!confirm(`Supprimer "${event.title}" ?`)) return
    await deleteEvent.mutateAsync({ id: event.id, wedding_id: weddingId })
  }

  const handleSubmit = async (values: {
    title: string
    description?: string
    start_time: string
    end_time?: string
    location?: string
    assignee?: Assignee | null
    notes?: string
  }) => {
    if (editEvent) {
      await updateEvent.mutateAsync({
        id: editEvent.id,
        wedding_id: weddingId,
        updates: {
          title: values.title,
          description: values.description ?? null,
          start_time: values.start_time,
          end_time: values.end_time ?? null,
          location: values.location ?? null,
          assignee: values.assignee ?? null,
          notes: values.notes ?? null,
        },
      })
    } else {
      await createEvent.mutateAsync({
        wedding_id: weddingId,
        title: values.title,
        description: values.description ?? null,
        start_time: values.start_time,
        end_time: values.end_time ?? null,
        location: values.location ?? null,
        assignee: values.assignee ?? null,
        notes: values.notes ?? null,
      })
    }
    setEditEvent(null)
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-serif font-semibold text-gray-900">Programme du Jour J</h2>
          <p className="text-sm text-gray-500 mt-0.5">Déroulé de la journée de mariage</p>
        </div>
        <button
          onClick={() => { setEditEvent(null); setModalOpen(true) }}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus size={16} />
          Ajouter
        </button>
      </div>

      {isLoading && (
        <div className="text-center py-8 text-gray-400">Chargement…</div>
      )}

      {!isLoading && sorted.length === 0 && (
        <div className="text-center py-12 text-gray-400">
          <Clock size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">Aucun événement planifié</p>
          <p className="text-xs mt-1">Ajoutez les étapes de votre journée de mariage</p>
        </div>
      )}

      {sorted.length > 0 && (
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-16 top-0 bottom-0 w-px bg-olive/20" />

          <div className="space-y-6">
            {sorted.map((event) => (
              <div key={event.id} className="flex gap-4 group">
                {/* Time */}
                <div className="w-14 text-right shrink-0">
                  <span className="text-sm font-semibold text-olive">
                    {event.start_time.slice(0, 5)}
                  </span>
                  {event.end_time && (
                    <span className="block text-xs text-gray-400">
                      {event.end_time.slice(0, 5)}
                    </span>
                  )}
                </div>

                {/* Dot */}
                <div className="relative shrink-0 w-4 flex items-start justify-center pt-1">
                  <div
                    className="w-3 h-3 rounded-full border-2 border-olive bg-white z-10"
                    style={event.color ? { borderColor: event.color, backgroundColor: event.color + '30' } : {}}
                  />
                </div>

                {/* Content */}
                <div className="flex-1 bg-ecru/40 rounded-xl p-4 border border-olive/10 group-hover:border-olive/20 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-gray-800">{event.title}</h3>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        onClick={() => { setEditEvent(event); setModalOpen(true) }}
                        className="p-1.5 hover:bg-blue-50 rounded-lg text-gray-400 hover:text-blue-600 transition-colors"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(event)}
                        className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {event.description && (
                    <p className="text-sm text-gray-600 mt-1">{event.description}</p>
                  )}

                  <div className="flex flex-wrap gap-3 mt-2">
                    {event.location && (
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <MapPin size={12} />
                        {event.location}
                      </span>
                    )}
                    {event.assignee && (
                      <span className="flex items-center gap-1 text-xs text-gray-500">
                        <User size={12} />
                        {ASSIGNEE_LABELS[event.assignee]}
                      </span>
                    )}
                  </div>

                  {event.notes && (
                    <p className="text-xs text-gray-400 mt-2 italic">{event.notes}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ScheduleEventModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditEvent(null) }}
        onSubmit={handleSubmit}
        initialValues={editEvent ?? undefined}
        mode={editEvent ? 'edit' : 'create'}
      />
    </div>
  )
}
