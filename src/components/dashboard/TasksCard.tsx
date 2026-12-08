import { Clock, User } from 'lucide-react'
import { format, isPast, isToday } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Task } from '../../types'

interface TasksCardProps {
  tasks: Task[]
  isLoading: boolean
}

function StatusBadge({ status }: { status: Task['status'] }) {
  const config: Record<Task['status'], { label: string; classes: string }> = {
    todo: { label: 'À faire', classes: 'bg-olive-100 text-olive-700' },
    in_progress: { label: 'En cours', classes: 'bg-citron-100 text-citron-700' },
    done: { label: 'Terminé', classes: 'bg-green-100 text-green-700' },
    cancelled: { label: 'Annulé', classes: 'bg-gray-100 text-gray-500' },
  }
  const { label, classes } = config[status] ?? { label: status, classes: 'bg-olive-100 text-olive-700' }
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${classes}`}>
      {label}
    </span>
  )
}

function PriorityDot({ priority }: { priority: Task['priority'] }) {
  const config: Record<Task['priority'], { color: string; label: string }> = {
    urgent: { color: 'bg-red-500', label: 'Urgente' },
    high: { color: 'bg-terracotta', label: 'Haute' },
    medium: { color: 'bg-citron', label: 'Normale' },
    low: { color: 'bg-olive-300', label: 'Basse' },
  }
  const { color, label } = config[priority] ?? { color: 'bg-olive-300', label: priority }
  return (
    <span title={label} className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${color}`} />
  )
}

const ASSIGNEE_LABELS: Record<string, string> = {
  matthieu: 'Matthieu',
  stephanie: 'Stéphanie',
  both: 'Tous les deux',
}

function DueDateLabel({ dueAt }: { dueAt: string | null }) {
  if (!dueAt) return null
  const date = new Date(dueAt)
  const overdue = isPast(date) && !isToday(date)
  const todayFlag = isToday(date)
  const label = todayFlag
    ? "Aujourd'hui"
    : overdue
      ? `En retard · ${format(date, 'd MMM', { locale: fr })}`
      : format(date, 'd MMM', { locale: fr })
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${overdue ? 'text-red-500 font-medium' : todayFlag ? 'text-terracotta font-medium' : 'text-olive-400'}`}>
      <Clock className="w-3 h-3" />
      {label}
    </span>
  )
}

function TaskRow({ task }: { task: Task }) {
  return (
    <li className="flex items-start gap-3 py-3 border-b border-olive-50 last:border-0">
      <PriorityDot priority={task.priority} />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-olive-800 font-medium leading-snug truncate">{task.title}</p>
        <div className="flex items-center flex-wrap gap-2 mt-1.5">
          <StatusBadge status={task.status} />
          <DueDateLabel dueAt={task.due_at} />
        </div>
      </div>
      {task.assignee && (
        <div className="flex items-center gap-1 flex-shrink-0 text-xs text-olive-500 bg-ecru rounded-full px-2 py-0.5">
          <User className="w-3 h-3" />
          <span>{ASSIGNEE_LABELS[task.assignee] ?? task.assignee}</span>
        </div>
      )}
    </li>
  )
}

function SkeletonRow() {
  return (
    <li className="flex items-start gap-3 py-3 border-b border-olive-50 last:border-0 animate-pulse">
      <div className="w-2 h-2 rounded-full bg-olive-200 mt-1.5 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-3/4 bg-olive-100 rounded" />
        <div className="h-3 w-1/3 bg-olive-100 rounded" />
      </div>
    </li>
  )
}

export function TasksCard({ tasks, isLoading }: TasksCardProps) {
  return (
    <div className="card">
      <h3 className="text-base font-semibold text-olive mb-4">Tâches prioritaires</h3>
      {isLoading ? (
        <ul className="divide-y divide-olive-50">
          {[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}
        </ul>
      ) : tasks.length === 0 ? (
        <p className="text-sm text-olive-400 text-center py-6">
          Aucune tâche urgente — tout est en ordre ! 🎉
        </p>
      ) : (
        <ul className="divide-y divide-olive-50">
          {tasks.map((task) => <TaskRow key={task.id} task={task} />)}
        </ul>
      )}
    </div>
  )
}
