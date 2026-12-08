// @ts-nocheck
import { clsx } from 'clsx'
import { Plus, MessageSquare, Loader2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { fr } from 'date-fns/locale'

// Live DB schema: chat_threads has { id, wedding_id, title, is_shared, created_by, created_at }
export interface ChatThreadRow {
  id: string
  wedding_id: string
  title: string | null
  is_shared: boolean
  created_by: string | null
  created_at: string
}

interface ThreadSidebarProps {
  threads: ChatThreadRow[]
  selectedId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  isCreating?: boolean
}

export default function ThreadSidebar({ threads, selectedId, onSelect, onCreate, isCreating }: ThreadSidebarProps) {
  return (
    <div className="w-56 shrink-0 flex flex-col bg-white border-r border-gray-100 h-full overflow-y-auto">
      <div className="flex items-center justify-between px-3 py-3 border-b border-gray-100">
        <span className="text-sm font-semibold text-gray-700">Conversations</span>
        <button
          onClick={onCreate}
          disabled={isCreating}
          className="flex items-center gap-1 text-xs text-olive hover:text-olive-700 font-medium transition-colors disabled:opacity-50"
          title="Nouvelle conversation"
        >
          {isCreating ? <Loader2 size={12} className="animate-spin" /> : <Plus size={14} />}
          Nouveau
        </button>
      </div>

      <div className="flex-1 p-2 space-y-0.5">
        {threads.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-6">Aucune conversation</p>
        )}
        {threads.map(thread => {
          const isSelected = selectedId === thread.id
          return (
            <button
              key={thread.id}
              onClick={() => onSelect(thread.id)}
              className={clsx(
                'w-full text-left rounded-lg px-3 py-2.5 transition-all',
                isSelected ? 'bg-olive text-white shadow-sm' : 'hover:bg-olive/5 text-gray-700'
              )}
            >
              <div className="flex items-start gap-2">
                <MessageSquare size={13} className={clsx('mt-0.5 shrink-0', isSelected ? 'text-white/80' : 'text-gray-400')} />
                <div className="min-w-0">
                  <p className={clsx('text-xs font-medium truncate', isSelected ? 'text-white' : 'text-gray-800')}>
                    {thread.title ?? 'Conversation'}
                  </p>
                  <p className={clsx('text-[10px] mt-0.5', isSelected ? 'text-white/60' : 'text-gray-400')}>
                    {formatDistanceToNow(new Date(thread.created_at), { locale: fr, addSuffix: true })}
                  </p>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
