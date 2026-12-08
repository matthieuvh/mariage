import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Plus,
  MessageSquare,
  AlertCircle,
} from 'lucide-react'
import { clsx } from 'clsx'
import { format, isPast, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { Task, Comment } from './planningTypes'
import {
  PRIORITY_LABELS,
  PRIORITY_COLORS,
  PRIORITY_DOT_COLORS,
  STATUS_LABELS,
  STATUS_COLORS,
  ASSIGNEE_LABELS,
  ASSIGNEE_SHORT,
  ASSIGNEE_BADGE_COLORS,
} from './planningTypes'
import type { Assignee, TaskStatus } from '../../types/index'
import { useComments, useCreateComment } from './usePlanning'

interface TaskRowProps {
  task: Task
  subTasks: Task[]
  weddingId: string
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onToggleStatus: (task: Task) => void
  onAddSubTask: (parentTask: Task) => void
  depth?: number
}

export default function TaskRow({
  task,
  subTasks,
  weddingId,
  onEdit,
  onDelete,
  onToggleStatus,
  onAddSubTask,
  depth = 0,
}: TaskRowProps) {
  const [expanded, setExpanded] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentAuthor, setCommentAuthor] = useState<Assignee>('matthieu')

  const { data: comments = [] } = useComments(expanded ? weddingId : undefined, task.id)
  const createComment = useCreateComment()

  const isOverdue =
    task.due_at &&
    task.status !== 'done' &&
    isPast(parseISO(task.due_at))

  const isDone = task.status === 'done'

  const handleStatusToggle = () => {
    onToggleStatus(task)
  }

  const handleSendComment = async () => {
    const body = commentText.trim()
    if (!body) return
    await createComment.mutateAsync({
      wedding_id: weddingId,
      entity_id: task.id,
      author: commentAuthor,
      body,
    })
    setCommentText('')
  }

  const getNextStatus = (current: TaskStatus): TaskStatus => {
    const cycle: TaskStatus[] = ['todo', 'in_progress', 'done']
    const idx = cycle.indexOf(current)
    return cycle[(idx + 1) % cycle.length]
  }

  return (
    <div className={clsx('border-b border-gray-100 last:border-0', depth > 0 && 'ml-8 border-l-2 border-olive/20 pl-4')}>
      {/* Main row */}
      <div
        className={clsx(
          'flex items-center gap-3 py-3 px-4 hover:bg-gray-50/50 transition-colors group',
          isDone && 'opacity-60'
        )}
      >
        {/* Status toggle */}
        <button
          onClick={handleStatusToggle}
          className="shrink-0 text-gray-400 hover:text-olive transition-colors"
          title={`Passer à : ${STATUS_LABELS[getNextStatus(task.status)]}`}
        >
          {isDone ? (
            <CheckCircle2 size={18} className="text-green-500" />
          ) : (
            <Circle size={18} />
          )}
        </button>

        {/* Priority chip */}
        <span
          className={clsx(
            'shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border',
            PRIORITY_COLORS[task.priority]
          )}
        >
          <span className={clsx('w-1.5 h-1.5 rounded-full', PRIORITY_DOT_COLORS[task.priority])} />
          {PRIORITY_LABELS[task.priority]}
        </span>

        {/* Title */}
        <span
          className={clsx(
            'flex-1 text-sm font-medium text-gray-800 truncate',
            isDone && 'line-through text-gray-400'
          )}
        >
          {task.title}
        </span>

        {/* Overdue indicator */}
        {isOverdue && (
          <AlertCircle size={15} className="shrink-0 text-red-500" aria-label="En retard" />
        )}

        {/* Due date */}
        {task.due_at && (
          <span
            className={clsx(
              'shrink-0 text-xs',
              isOverdue ? 'text-red-600 font-medium' : 'text-gray-400'
            )}
          >
            {format(parseISO(task.due_at), 'd MMM', { locale: fr })}
          </span>
        )}

        {/* Assignee badge */}
        {task.assignee && (
          <span
            className={clsx(
              'shrink-0 inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold',
              ASSIGNEE_BADGE_COLORS[task.assignee]
            )}
            title={ASSIGNEE_LABELS[task.assignee]}
          >
            {ASSIGNEE_SHORT[task.assignee]}
          </span>
        )}

        {/* Status badge */}
        <span
          className={clsx(
            'shrink-0 badge text-xs cursor-pointer',
            STATUS_COLORS[task.status]
          )}
          onClick={handleStatusToggle}
          title="Changer le statut"
        >
          {STATUS_LABELS[task.status]}
        </span>

        {/* Subtask count */}
        {subTasks.length > 0 && (
          <span className="shrink-0 text-xs text-gray-400">
            {subTasks.filter((s) => s.status === 'done').length}/{subTasks.length}
          </span>
        )}

        {/* Actions (visible on hover) */}
        <div className="shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {depth === 0 && (
            <button
              onClick={() => onAddSubTask(task)}
              className="p-1 hover:bg-olive/10 rounded text-gray-400 hover:text-olive transition-colors"
              title="Ajouter une sous-tâche"
            >
              <Plus size={14} />
            </button>
          )}
          <button
            onClick={() => onEdit(task)}
            className="p-1 hover:bg-blue-50 rounded text-gray-400 hover:text-blue-600 transition-colors"
            title="Modifier"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => onDelete(task)}
            className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-600 transition-colors"
            title="Supprimer"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="shrink-0 p-1 hover:bg-gray-100 rounded transition-colors text-gray-400"
        >
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {/* Expanded panel */}
      {expanded && (
        <div className="px-12 pb-4 space-y-4 bg-gray-50/50">
          {/* Description */}
          {task.description && (
            <p className="text-sm text-gray-600 leading-relaxed">{task.description}</p>
          )}

          {/* Sub-tasks */}
          {depth === 0 && subTasks.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Sous-tâches ({subTasks.length})
              </p>
              <div className="bg-white rounded-lg border border-gray-100 divide-y divide-gray-100">
                {subTasks.map((sub) => (
                  <TaskRow
                    key={sub.id}
                    task={sub}
                    subTasks={[]}
                    weddingId={weddingId}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onToggleStatus={onToggleStatus}
                    onAddSubTask={() => {}}
                    depth={1}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-1">
              <MessageSquare size={12} />
              Commentaires ({comments.length})
            </p>
            {comments.length > 0 && (
              <div className="space-y-2 mb-3">
                {comments.map((c: Comment) => (
                  <div key={c.id} className="bg-white rounded-lg p-3 border border-gray-100">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-olive">
                        {c.author === 'matthieu' ? 'Matthieu' : c.author === 'stephanie' ? 'Stéphanie' : 'Tous les deux'}
                      </span>
                      <span className="text-xs text-gray-400">
                        {format(new Date(c.created_at), 'd MMM HH:mm', { locale: fr })}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{c.body}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <select
                value={commentAuthor}
                onChange={(e) => setCommentAuthor(e.target.value as Assignee)}
                className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 text-gray-600 bg-white focus:outline-none focus:ring-1 focus:ring-olive/50 shrink-0"
              >
                <option value="matthieu">Matthieu</option>
                <option value="stephanie">Stéphanie</option>
              </select>
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendComment()}
                className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-olive/50 focus:border-olive"
                placeholder="Ajouter un commentaire…"
              />
              <button
                onClick={handleSendComment}
                disabled={!commentText.trim() || createComment.isPending}
                className="px-3 py-1.5 bg-olive text-white text-xs rounded-lg hover:bg-olive-600 disabled:opacity-40 transition-colors shrink-0"
              >
                Envoyer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
