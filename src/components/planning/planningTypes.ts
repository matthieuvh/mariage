// Local types for planning (extend DB types with UI needs)
import type { Assignee, TaskPriority, TaskStatus } from '../../types/index'

export type { TaskPriority, TaskStatus }

export interface Task {
  id: string
  wedding_id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  assignee: Assignee | null
  due_at: string | null
  parent_id: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface Comment {
  id: string
  wedding_id: string
  author: Assignee
  body: string
  entity_type: string
  entity_id: string
  parent_id: string | null
  created_at: string
  updated_at: string
  edited: boolean
}

export interface ScheduleEvent {
  id: string
  wedding_id: string
  title: string
  description: string | null
  start_time: string
  end_time: string | null
  location: string | null
  assignee: Assignee | null
  notes: string | null
  color: string | null
  is_public: boolean
  created_at: string
  updated_at: string
}

export const PRIORITY_ORDER: TaskPriority[] = ['urgent', 'high', 'medium', 'low']

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  urgent: 'Urgente',
  high: 'Élevée',
  medium: 'Normale',
  low: 'Basse',
}

export const PRIORITY_COLORS: Record<TaskPriority, string> = {
  urgent: 'bg-red-100 text-red-700 border-red-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  medium: 'bg-citron-100 text-citron-700 border-citron-200',
  low: 'bg-gray-100 text-gray-600 border-gray-200',
}

export const PRIORITY_DOT_COLORS: Record<TaskPriority, string> = {
  urgent: 'bg-red-500',
  high: 'bg-orange-500',
  medium: 'bg-citron-500',
  low: 'bg-gray-400',
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'À faire',
  in_progress: 'En cours',
  done: 'Terminé',
  cancelled: 'Annulé',
}

export const STATUS_COLORS: Record<TaskStatus, string> = {
  todo: 'bg-gray-100 text-gray-600',
  in_progress: 'bg-blue-100 text-blue-700',
  done: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
}

export const ASSIGNEE_LABELS: Record<Assignee, string> = {
  matthieu: 'Matthieu',
  stephanie: 'Stéphanie',
  both: 'Tous les deux',
}

export const ASSIGNEE_SHORT: Record<Assignee, string> = {
  matthieu: 'M',
  stephanie: 'S',
  both: 'M+S',
}

export const ASSIGNEE_BADGE_COLORS: Record<Assignee, string> = {
  matthieu: 'bg-blue-100 text-blue-700',
  stephanie: 'bg-pink-100 text-pink-700',
  both: 'bg-olive-100 text-olive-700',
}
