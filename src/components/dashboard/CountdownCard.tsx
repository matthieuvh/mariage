import { useEffect, useState } from 'react'
import { CalendarHeart, Pencil, Check, X } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface CountdownCardProps {
  eventDate: string | null
  title?: string | null
  onUpdate?: (title: string, eventDate: string | null) => Promise<void>
  isUpdating?: boolean
}

interface TimeLeft {
  days: number
  hours: number
  minutes: number
  seconds: number
  isPast: boolean
}

function computeTimeLeft(eventDate: string): TimeLeft {
  const target = new Date(eventDate)
  const now = new Date()
  const diff = target.getTime() - now.getTime()

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true }
  }

  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return { days, hours, minutes, seconds, isPast: false }
}

function TimeUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-serif text-3xl sm:text-4xl text-olive-800 tabular-nums leading-none">
        {String(value).padStart(2, '0')}
      </span>
      <span className="text-xs text-olive-400 mt-1 uppercase tracking-wider font-light">
        {label}
      </span>
    </div>
  )
}

function Separator() {
  return (
    <span className="font-serif text-2xl text-olive-300 leading-none mb-5 select-none">
      :
    </span>
  )
}

export function CountdownCard({ eventDate, title, onUpdate, isUpdating }: CountdownCardProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(
    eventDate ? computeTimeLeft(eventDate) : null,
  )
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(title ?? '')
  const [editDate, setEditDate] = useState(
    eventDate ? eventDate.slice(0, 10) : '',
  )

  useEffect(() => {
    if (!eventDate) return
    const tick = () => setTimeLeft(computeTimeLeft(eventDate))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [eventDate])

  // Sync local state when props change
  useEffect(() => { setEditTitle(title ?? '') }, [title])
  useEffect(() => { setEditDate(eventDate ? eventDate.slice(0, 10) : '') }, [eventDate])

  const handleSave = async () => {
    if (!onUpdate) return
    await onUpdate(editTitle, editDate || null)
    setEditing(false)
  }

  const handleCancel = () => {
    setEditTitle(title ?? '')
    setEditDate(eventDate ? eventDate.slice(0, 10) : '')
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="bg-white/70 rounded-2xl border border-olive-100 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <CalendarHeart className="w-5 h-5 text-olive" />
          <h2 className="font-serif text-lg text-olive-800">Votre mariage</h2>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-olive-600 mb-1">Nom du mariage</label>
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-olive-200 bg-white text-sm text-olive-900 focus:outline-none focus:ring-2 focus:ring-olive/50"
              placeholder="Matthieu & Stéphanie"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-olive-600 mb-1">Date du mariage</label>
            <input
              type="date"
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-olive-200 bg-white text-sm text-olive-900 focus:outline-none focus:ring-2 focus:ring-olive/50"
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSave}
              disabled={isUpdating}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-olive text-white text-xs font-medium hover:bg-olive/90 disabled:opacity-60 transition"
            >
              <Check size={13} />
              {isUpdating ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            <button
              onClick={handleCancel}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50 transition"
            >
              <X size={13} />
              Annuler
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!eventDate || !timeLeft) {
    return (
      <div className="bg-white/70 rounded-2xl border border-olive-100 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <CalendarHeart className="w-5 h-5 text-olive" />
          <h2 className="font-serif text-lg text-olive-800">Votre mariage</h2>
        </div>
        <p className="text-sm text-olive-500 mb-4">
          Vous n'avez pas encore fixé la date de votre mariage.
        </p>
        {onUpdate && (
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:text-terracotta/80 transition"
          >
            <Pencil size={13} />
            Fixer la date
          </button>
        )}
      </div>
    )
  }

  const formattedDate = format(new Date(eventDate), 'EEEE d MMMM yyyy', { locale: fr })

  return (
    <div className="bg-white/70 rounded-2xl border border-olive-100 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <CalendarHeart className="w-5 h-5 text-olive" />
          <h2 className="font-serif text-lg text-olive-800">Votre mariage</h2>
        </div>
        {onUpdate && (
          <button
            onClick={() => setEditing(true)}
            className="p-1.5 rounded-lg hover:bg-olive/10 text-olive-400 hover:text-olive transition"
            title="Modifier la date"
          >
            <Pencil size={14} />
          </button>
        )}
      </div>
      <p className="text-xs text-olive-400 mb-5 capitalize">{formattedDate}</p>

      {timeLeft.isPast ? (
        <div className="text-center py-2">
          <p className="font-serif text-2xl text-terracotta">Félicitations !</p>
          <p className="text-sm text-olive-500 mt-1">Votre grand jour est arrivé !</p>
        </div>
      ) : (
        <>
          <div className="text-center mb-5">
            <span className="inline-block bg-terracotta/10 text-terracotta font-serif text-lg px-4 py-1 rounded-full">
              J&#8209;{timeLeft.days}
            </span>
          </div>
          <div className="flex items-end justify-center gap-3">
            <TimeUnit value={timeLeft.days} label="jours" />
            <Separator />
            <TimeUnit value={timeLeft.hours} label="heures" />
            <Separator />
            <TimeUnit value={timeLeft.minutes} label="minutes" />
            <Separator />
            <TimeUnit value={timeLeft.seconds} label="secondes" />
          </div>
        </>
      )}
    </div>
  )
}
