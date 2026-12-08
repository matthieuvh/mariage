import { useEffect, useState } from 'react'
import { CalendarHeart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface CountdownCardProps {
  /** wedding_date column from weddings table */
  eventDate: string | null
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

export function CountdownCard({ eventDate }: CountdownCardProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(
    eventDate ? computeTimeLeft(eventDate) : null,
  )

  useEffect(() => {
    if (!eventDate) return

    const tick = () => setTimeLeft(computeTimeLeft(eventDate))
    tick()

    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [eventDate])

  // No date set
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
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:text-terracotta-600 transition"
        >
          Fixer la date →
        </Link>
      </div>
    )
  }

  const formattedDate = format(new Date(eventDate), 'EEEE d MMMM yyyy', { locale: fr })

  return (
    <div className="bg-white/70 rounded-2xl border border-olive-100 p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <CalendarHeart className="w-5 h-5 text-olive" />
        <h2 className="font-serif text-lg text-olive-800">Votre mariage</h2>
      </div>
      <p className="text-xs text-olive-400 mb-5 capitalize">{formattedDate}</p>

      {timeLeft.isPast ? (
        <div className="text-center py-2">
          <p className="font-serif text-2xl text-terracotta">Félicitations !</p>
          <p className="text-sm text-olive-500 mt-1">Votre grand jour est arrivé !</p>
        </div>
      ) : (
        <>
          {/* D-J headline */}
          <div className="text-center mb-5">
            <span className="inline-block bg-terracotta/10 text-terracotta font-serif text-lg px-4 py-1 rounded-full">
              J&#8209;{timeLeft.days}
            </span>
          </div>

          {/* Countdown row */}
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

function Separator() {
  return (
    <span className="font-serif text-2xl text-olive-300 leading-none mb-5 select-none">
      :
    </span>
  )
}
