import { useState, useMemo } from 'react'
import { Plus, List, CalendarDays, Filter, AlertTriangle } from 'lucide-react'
import { clsx } from 'clsx'
import { isPast, parseISO } from 'date-fns'
import { useWeddingId, useTasks, useCreateTask, useUpdateTask, useDeleteTask } from '../components/planning/usePlanning'
import TaskRow from '../components/planning/TaskRow'
import TaskModal from '../components/planning/TaskModal'
import CalendarView from '../components/planning/CalendarView'
import ScheduleTimeline from '../components/planning/ScheduleTimeline'
import {
  PRIORITY_ORDER,
  PRIORITY_LABELS,
  STATUS_LABELS,
  ASSIGNEE_LABELS,
} from '../components/planning/planningTypes'
import type { Task, TaskPriority, TaskStatus } from '../components/planning/planningTypes'
import type { Assignee } from '../types/index'

type ViewMode = 'liste' | 'calendrier'

export default function PlanningPage() {
  const [view, setView] = useState<ViewMode>('liste')
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all')
  const [filterAssignee, setFilterAssignee] = useState<Assignee | 'all'>('all')
  const [filterPriority, setFilterPriority] = useState<TaskPriority | 'all'>('all')
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null)

  const { data: weddingId, isLoading: isLoadingWedding } = useWeddingId()
  const { data: allTasks = [], isLoading: isLoadingTasks } = useTasks(weddingId)
  const createTask = useCreateTask()
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()

  // Split tasks: top-level vs sub-tasks
  const topLevelTasks = useMemo(
    () => allTasks.filter((t) => !t.parent_id),
    [allTasks]
  )

  const subTaskMap = useMemo(() => {
    const map: Record<string, Task[]> = {}
    allTasks.forEach((t) => {
      if (t.parent_id) {
        if (!map[t.parent_id]) map[t.parent_id] = []
        map[t.parent_id].push(t)
      }
    })
    return map
  }, [allTasks])

  // Filter top-level tasks
  const filteredTasks = useMemo(() => {
    return topLevelTasks.filter((t) => {
      if (filterStatus !== 'all' && t.status !== filterStatus) return false
      if (filterAssignee !== 'all' && t.assignee !== filterAssignee) return false
      if (filterPriority !== 'all' && t.priority !== filterPriority) return false
      return true
    })
  }, [topLevelTasks, filterStatus, filterAssignee, filterPriority])

  // Group by priority
  const groupedTasks = useMemo(() => {
    const groups: Record<TaskPriority, Task[]> = {
      urgent: [],
      high: [],
      medium: [],
      low: [],
    }
    filteredTasks.forEach((t) => {
      groups[t.priority].push(t)
    })
    return groups
  }, [filteredTasks])

  const overdueCount = useMemo(
    () =>
      topLevelTasks.filter(
        (t) => t.due_at && t.status !== 'done' && isPast(parseISO(t.due_at))
      ).length,
    [topLevelTasks]
  )

  const handleToggleStatus = async (task: Task) => {
    const nextStatus: Record<TaskStatus, TaskStatus> = {
      todo: 'in_progress',
      in_progress: 'done',
      done: 'todo',
      cancelled: 'todo',
    }
    const newStatus = nextStatus[task.status]
    await updateTask.mutateAsync({
      id: task.id,
      wedding_id: weddingId!,
      updates: {
        status: newStatus,
      },
    })
  }

  const handleDelete = async (task: Task) => {
    if (!confirm(`Supprimer la tâche "${task.title}" ?`)) return
    await deleteTask.mutateAsync({ id: task.id, wedding_id: weddingId! })
  }

  const handleAddSubTask = (parentTask: Task) => {
    setDefaultParentId(parentTask.id)
    setEditTask(null)
    setTaskModalOpen(true)
  }

  const handleOpenCreate = () => {
    setDefaultParentId(null)
    setEditTask(null)
    setTaskModalOpen(true)
  }

  const handleSubmitTask = async (values: {
    title: string
    description?: string
    priority: TaskPriority
    assignee?: Assignee | null
    due_at?: string
    status: TaskStatus
    parent_id?: string | null
  }) => {
    if (editTask) {
      await updateTask.mutateAsync({
        id: editTask.id,
        wedding_id: weddingId!,
        updates: {
          title: values.title,
          description: values.description ?? null,
          priority: values.priority,
          assignee: values.assignee ?? null,
          due_at: values.due_at ?? null,
          status: values.status,
        },
      })
    } else {
      await createTask.mutateAsync({
        wedding_id: weddingId!,
        title: values.title,
        description: values.description,
        priority: values.priority,
        assignee: values.assignee ?? null,
        due_at: values.due_at ?? null,
        parent_id: values.parent_id ?? defaultParentId,
      })
    }
    setEditTask(null)
    setDefaultParentId(null)
  }

  const isLoading = isLoadingWedding || isLoadingTasks

  const statuses: (TaskStatus | 'all')[] = ['all', 'todo', 'in_progress', 'done', 'cancelled']
  const assignees: (Assignee | 'all')[] = ['all', 'matthieu', 'stephanie', 'both']
  const priorities: (TaskPriority | 'all')[] = ['all', 'urgent', 'high', 'medium', 'low']

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="font-serif text-3xl font-semibold text-gray-900">Planning</h1>
          <p className="text-sm text-gray-500 mt-1">
            {topLevelTasks.length} tâche{topLevelTasks.length !== 1 ? 's' : ''}
            {overdueCount > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 text-red-600 font-medium">
                <AlertTriangle size={12} />
                {overdueCount} en retard
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-white border border-gray-200 rounded-lg p-0.5">
            <button
              onClick={() => setView('liste')}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                view === 'liste'
                  ? 'bg-olive text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              )}
            >
              <List size={15} />
              Liste
            </button>
            <button
              onClick={() => setView('calendrier')}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors',
                view === 'calendrier'
                  ? 'bg-olive text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              )}
            >
              <CalendarDays size={15} />
              Calendrier
            </button>
          </div>
          <button
            onClick={handleOpenCreate}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus size={16} />
            Nouvelle tâche
          </button>
        </div>
      </div>

      {/* Filters */}
      {view === 'liste' && (
        <div className="card py-3 px-4">
          <div className="flex flex-wrap gap-4 items-center">
            <span className="flex items-center gap-1.5 text-sm font-medium text-gray-600">
              <Filter size={14} />
              Filtres
            </span>

            {/* Status filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400">Statut</span>
              <div className="flex gap-1">
                {statuses.map((s) => (
                  <button
                    key={s}
                    onClick={() => setFilterStatus(s)}
                    className={clsx(
                      'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
                      filterStatus === s
                        ? 'bg-olive text-white border-olive'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-olive/40'
                    )}
                  >
                    {s === 'all' ? 'Tous' : STATUS_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Assignee filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400">Responsable</span>
              <div className="flex gap-1">
                {assignees.map((a) => (
                  <button
                    key={a}
                    onClick={() => setFilterAssignee(a)}
                    className={clsx(
                      'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
                      filterAssignee === a
                        ? 'bg-olive text-white border-olive'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-olive/40'
                    )}
                  >
                    {a === 'all' ? 'Tous' : ASSIGNEE_LABELS[a]}
                  </button>
                ))}
              </div>
            </div>

            {/* Priority filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400">Priorité</span>
              <div className="flex gap-1">
                {priorities.map((p) => (
                  <button
                    key={p}
                    onClick={() => setFilterPriority(p)}
                    className={clsx(
                      'px-2.5 py-1 rounded-full text-xs font-medium transition-colors border',
                      filterPriority === p
                        ? 'bg-olive text-white border-olive'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-olive/40'
                    )}
                  >
                    {p === 'all' ? 'Toutes' : PRIORITY_LABELS[p]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="card flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3 text-gray-400">
            <div className="w-8 h-8 border-2 border-olive border-t-transparent rounded-full animate-spin" />
            <span className="text-sm">Chargement…</span>
          </div>
        </div>
      )}

      {/* List view */}
      {!isLoading && view === 'liste' && (
        <div className="space-y-6">
          {PRIORITY_ORDER.map((priority) => {
            const tasks = groupedTasks[priority]
            if (tasks.length === 0) return null
            return (
              <div key={priority} className="card p-0 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {PRIORITY_LABELS[priority]}
                  </span>
                  <span className="text-xs text-gray-400">({tasks.length})</span>
                </div>
                <div>
                  {tasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      subTasks={subTaskMap[task.id] ?? []}
                      weddingId={weddingId!}
                      onEdit={(t) => { setEditTask(t); setTaskModalOpen(true) }}
                      onDelete={handleDelete}
                      onToggleStatus={handleToggleStatus}
                      onAddSubTask={handleAddSubTask}
                    />
                  ))}
                </div>
              </div>
            )
          })}

          {filteredTasks.length === 0 && (
            <div className="card text-center py-16">
              <p className="text-gray-400 text-sm">Aucune tâche ne correspond aux filtres</p>
              <button
                onClick={handleOpenCreate}
                className="mt-4 btn-primary text-sm"
              >
                Créer une tâche
              </button>
            </div>
          )}
        </div>
      )}

      {/* Calendar view */}
      {!isLoading && view === 'calendrier' && (
        <CalendarView tasks={allTasks} />
      )}

      {/* Programme du Jour J */}
      {!isLoading && weddingId && (
        <ScheduleTimeline weddingId={weddingId} />
      )}

      {/* Task modal */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => { setTaskModalOpen(false); setEditTask(null); setDefaultParentId(null) }}
        onSubmit={handleSubmitTask}
        initialValues={
          editTask
            ? editTask
            : defaultParentId
            ? { parent_id: defaultParentId }
            : undefined
        }
        parentTasks={topLevelTasks}
        mode={editTask ? 'edit' : 'create'}
      />
    </div>
  )
}
