// @ts-nocheck
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import { Sparkles } from 'lucide-react'
import { clsx } from 'clsx'
import MarkdownRenderer from './MarkdownRenderer'

// Live DB schema: chat_messages has role + content (not author + body)
export interface ChatMessageRow {
  id: string
  thread_id: string
  wedding_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  author_id: string | null
  metadata: unknown
  created_at: string
  // virtual field when streaming
  _author?: 'matthieu' | 'stephanie' | 'ai'
  _body?: string
}

interface MessageBubbleProps {
  message: ChatMessageRow
  isStreaming?: boolean
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-0.5 ml-1">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"
          style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.9s' }}
        />
      ))}
    </span>
  )
}

export default function MessageBubble({ message, isStreaming }: MessageBubbleProps) {
  const isAI = message.role === 'assistant'
  const content = message.content ?? ''

  return (
    <div className={clsx('flex gap-3 max-w-[85%]', !isAI ? 'ml-auto flex-row-reverse' : 'mr-auto')}>
      {/* Avatar */}
      <div className={clsx(
        'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1',
        isAI ? 'bg-olive text-white' : 'bg-terracotta text-white'
      )}>
        {isAI
          ? <Sparkles size={14} />
          : <span className="text-xs font-semibold">M</span>
        }
      </div>

      {/* Bubble */}
      <div className={clsx(
        'rounded-2xl px-4 py-3 shadow-sm',
        isAI
          ? 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
          : 'bg-terracotta/10 border border-terracotta/20 text-gray-800 rounded-tr-sm'
      )}>
        <MarkdownRenderer content={content} className="text-sm" />
        {isStreaming && <TypingDots />}
        <p className={clsx('text-[10px] mt-1.5', isAI ? 'text-gray-400' : 'text-terracotta/60')}>
          {format(new Date(message.created_at), 'HH:mm', { locale: fr })}
        </p>
      </div>
    </div>
  )
}
