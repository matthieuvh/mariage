// @ts-nocheck
import { useState, useRef, useEffect, useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Send, Paperclip, AlertTriangle, Loader2, ChevronRight } from 'lucide-react'
import { clsx } from 'clsx'
import { supabase } from '../lib/supabase'
import { useWeddingId } from '../hooks/useWeddingId'
import {
  useChatThreads,
  useChatMessages,
  useCreateThread,
  useInsertMessage,
} from '../components/assistant/useAssistant'
import ThreadSidebar from '../components/assistant/ThreadSidebar'
import MessageBubble, { type ChatMessageRow } from '../components/assistant/MessageBubble'
import ProposalCard, { parseProposalFromText, type AIProposalData } from '../components/assistant/ProposalCard'
import ContextPanel from '../components/assistant/ContextPanel'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string

// ─── Fake streaming message ───────────────────────────────────────────────────
function makeStreamingMessage(threadId: string, weddingId: string, content: string): ChatMessageRow {
  return {
    id: '__streaming__',
    created_at: new Date().toISOString(),
    thread_id: threadId,
    wedding_id: weddingId,
    role: 'assistant',
    content,
    author_id: null,
    metadata: null,
  }
}

export default function AssistantPage() {
  const weddingId = useWeddingId()
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null)
  const [inputText, setInputText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [streamingContent, setStreamingContent] = useState<string | null>(null)
  const [edgeFnError, setEdgeFnError] = useState<string | null>(null)
  const [pendingProposals, setPendingProposals] = useState<AIProposalData[]>([])
  const [attachedFile, setAttachedFile] = useState<File | null>(null)
  const [isAnalyzingPdf, setIsAnalyzingPdf] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const { data: threads = [] } = useChatThreads()
  const { data: messages = [] } = useChatMessages(selectedThreadId)
  const createThread = useCreateThread()
  const insertMessage = useInsertMessage()

  // Fetch wedding info for context panel
  const { data: wedding } = useQuery({
    queryKey: ['wedding_info', weddingId],
    enabled: !!weddingId,
    queryFn: async () => {
      const { data } = await supabase
        .from('weddings')
        .select('title, event_date, target_budget_cents')
        .eq('id', weddingId!)
        .single()
      return data
    },
  })

  // Auto-select first thread
  useEffect(() => {
    if (!selectedThreadId && threads.length > 0) {
      setSelectedThreadId(threads[0].id)
    }
  }, [threads, selectedThreadId])

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  const handleCreateThread = async () => {
    const thread = await createThread.mutateAsync('Nouvelle conversation')
    setSelectedThreadId(thread.id)
  }

  const getAuthToken = async (): Promise<string | null> => {
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token ?? null
  }

  const streamResponse = async (res: Response, threadId: string, weddingId: string) => {
    const reader = res.body?.getReader()
    const decoder = new TextDecoder()
    let accumulated = ''

    if (!reader) throw new Error('No response body')

    setStreamingContent('')

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split('\n')
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6)
          if (data === '[DONE]') break
          accumulated += data
          setStreamingContent(accumulated)
        }
      }
    }

    setStreamingContent(null)

    if (accumulated) {
      await insertMessage.mutateAsync({
        thread_id: threadId,
        role: 'assistant',
        content: accumulated,
      })

      const proposal = parseProposalFromText(accumulated)
      if (proposal) {
        setPendingProposals(prev => [...prev, proposal])
      }
    }
  }

  const sendMessage = useCallback(async () => {
    const text = inputText.trim()
    if ((!text && !attachedFile) || isSending || !weddingId) return

    setIsSending(true)
    setEdgeFnError(null)

    // Ensure there's a thread
    let threadId = selectedThreadId
    if (!threadId) {
      const thread = await createThread.mutateAsync(text.slice(0, 60) || 'Nouvelle conversation')
      threadId = thread.id
      setSelectedThreadId(threadId)
    }

    setInputText('')
    setAttachedFile(null)

    // Insert user message
    await insertMessage.mutateAsync({
      thread_id: threadId,
      role: 'user',
      content: text || `[Fichier joint : ${attachedFile?.name}]`,
      metadata: attachedFile ? { attachment: { name: attachedFile.name, type: attachedFile.type } } : undefined,
    })

    // Handle PDF analysis
    if (attachedFile && attachedFile.type === 'application/pdf') {
      setIsAnalyzingPdf(true)
      setStreamingContent('Analyse du PDF en cours…')
      try {
        const token = await getAuthToken()
        const form = new FormData()
        form.append('file', attachedFile)
        form.append('thread_id', threadId)
        form.append('wedding_id', weddingId)

        const res = await fetch(`${supabaseUrl}/functions/v1/analyze-pdf`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: form,
        })

        if (!res.ok) {
          if (res.status === 404 || res.status === 503) throw new Error('unavailable')
          throw new Error(`HTTP ${res.status}`)
        }

        await streamResponse(res, threadId, weddingId)
      } catch (err: any) {
        setEdgeFnError(err.message === 'unavailable'
          ? 'Assistant IA non configuré. Vérifiez votre clé OpenAI.'
          : 'Erreur lors de l\'analyse du PDF.')
        setStreamingContent(null)
      } finally {
        setIsAnalyzingPdf(false)
        setIsSending(false)
      }
      return
    }

    // AI Chat
    try {
      const token = await getAuthToken()
      const context = {
        wedding_id: weddingId,
        weddingTitle: wedding?.title,
        eventDate: wedding?.event_date,
        budgetTotalCents: wedding?.target_budget_cents,
      }

      const res = await fetch(`${supabaseUrl}/functions/v1/ai-chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ thread_id: threadId, message: text, context }),
      })

      if (!res.ok) {
        if (res.status === 404 || res.status === 503) throw new Error('unavailable')
        throw new Error(`HTTP ${res.status}`)
      }

      await streamResponse(res, threadId, weddingId)
    } catch (err: any) {
      setEdgeFnError(err.message === 'unavailable'
        ? 'Assistant IA non configuré. Vérifiez votre clé OpenAI.'
        : `Erreur de communication avec l'assistant : ${err.message}`)
      setStreamingContent(null)
    } finally {
      setIsSending(false)
    }
  }, [inputText, attachedFile, isSending, weddingId, selectedThreadId, wedding, insertMessage, createThread])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const handleApplyProposal = async (proposal: AIProposalData) => {
    const token = await getAuthToken()
    const res = await fetch(`${supabaseUrl}/functions/v1/apply-proposal`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ proposal_id: proposal.id, wedding_id: weddingId }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)

    await supabase.from('activity_log').insert({
      wedding_id: weddingId!,
      actor: 'ai',
      action: 'proposal_applied',
      entity_type: 'ai_proposals',
      entity_id: proposal.id,
      entity_label: proposal.title,
    })
  }

  const handleIgnoreProposal = (proposalId: string) => {
    setPendingProposals(prev => prev.filter(p => p.id !== proposalId))
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.size > 10 * 1024 * 1024) { alert('Fichier trop volumineux (max 10 Mo)'); return }
    setAttachedFile(f)
  }

  // Merge DB messages with streaming
  const allMessages: ChatMessageRow[] = streamingContent !== null && selectedThreadId && weddingId
    ? [...messages, makeStreamingMessage(selectedThreadId, weddingId, streamingContent)]
    : messages

  const lastAiMsgIdx = allMessages.map(m => m.role).lastIndexOf('assistant')

  return (
    <div className="flex h-full overflow-hidden">
      {/* Thread sidebar */}
      <ThreadSidebar
        threads={threads}
        selectedId={selectedThreadId}
        onSelect={setSelectedThreadId}
        onCreate={handleCreateThread}
        isCreating={createThread.isPending}
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-white shrink-0">
          <div>
            <h1 className="font-serif text-lg font-bold text-gray-900">Assistant IA</h1>
            {selectedThreadId && (
              <p className="text-xs text-gray-400">
                {threads.find(t => t.id === selectedThreadId)?.title ?? ''}
              </p>
            )}
          </div>
          <div className="w-64">
            <ContextPanel
              weddingTitle={wedding?.title}
              eventDate={wedding?.event_date}
              budgetTotalCents={wedding?.target_budget_cents}
            />
          </div>
        </div>

        {/* Error banner */}
        {edgeFnError && (
          <div className="flex items-start gap-2 px-5 py-3 bg-orange-50 border-b border-orange-100">
            <AlertTriangle size={15} className="text-orange-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-orange-800">{edgeFnError}</p>
              <p className="text-xs text-orange-600 mt-0.5">
                L'application reste entièrement fonctionnelle. L'assistant IA nécessite une configuration serveur supplémentaire.
              </p>
            </div>
            <button onClick={() => setEdgeFnError(null)} className="ml-auto text-orange-400 hover:text-orange-600 text-xs">
              ✕
            </button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {!selectedThreadId ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 bg-olive/10 rounded-full flex items-center justify-center mb-4">
                <span className="text-2xl">✨</span>
              </div>
              <p className="text-gray-600 font-medium">Votre assistant mariage</p>
              <p className="text-sm text-gray-400 mt-1 max-w-xs">
                Créez une conversation pour commencer à discuter avec l'assistant IA.
              </p>
              <button
                onClick={handleCreateThread}
                className="mt-4 flex items-center gap-1.5 px-4 py-2 bg-olive text-white text-sm font-medium rounded-lg hover:bg-olive-600 transition-colors"
              >
                <ChevronRight size={15} />
                Commencer
              </button>
            </div>
          ) : allMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-gray-400 text-sm">Envoyez un message pour commencer</p>
              <div className="mt-4 grid grid-cols-2 gap-2 max-w-sm">
                {[
                  'Quelle est la meilleure organisation pour 100 personnes ?',
                  'Aide-moi à planifier mon budget fleurs',
                  'Quelles questions poser à mon traiteur ?',
                  'Conseils pour le plan de table',
                ].map((suggestion, i) => (
                  <button
                    key={i}
                    onClick={() => setInputText(suggestion)}
                    className="text-xs text-left p-2.5 bg-ecru/50 hover:bg-ecru rounded-lg text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {allMessages.map((msg, i) => {
                const isLast = i === allMessages.length - 1
                const isStreaming = isLast && msg.id === '__streaming__'
                const isLastAi = i === lastAiMsgIdx && !isStreaming
                return (
                  <div key={msg.id + i}>
                    <MessageBubble message={msg} isStreaming={isStreaming} />
                    {/* Show proposals after last AI message only */}
                    {isLastAi && pendingProposals.length > 0 && (
                      <div className="ml-11 space-y-2 mt-2">
                        {pendingProposals.map(p => (
                          <ProposalCard
                            key={p.id}
                            proposal={p}
                            onApply={handleApplyProposal}
                            onIgnore={handleIgnoreProposal}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        {selectedThreadId && (
          <div className="border-t border-gray-100 px-4 py-3 bg-white shrink-0">
            {/* Attached file indicator */}
            {attachedFile && (
              <div className="flex items-center gap-2 mb-2 px-3 py-1.5 bg-olive/5 border border-olive/20 rounded-lg">
                <Paperclip size={12} className="text-olive" />
                <span className="text-xs text-gray-600 flex-1 truncate">{attachedFile.name}</span>
                <button onClick={() => setAttachedFile(null)} className="text-gray-400 hover:text-gray-600">✕</button>
              </div>
            )}
            {isAnalyzingPdf && (
              <div className="flex items-center gap-2 mb-2 text-xs text-olive">
                <Loader2 size={12} className="animate-spin" />
                Analyse en cours…
              </div>
            )}

            <div className="flex items-end gap-2">
              <button
                onClick={() => fileRef.current?.click()}
                className="text-gray-400 hover:text-olive transition-colors p-1.5 shrink-0 mb-0.5"
                title="Joindre un PDF (max 10 Mo)"
              >
                <Paperclip size={18} />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={handleFileChange}
              />

              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Écrivez votre message… (Ctrl+Entrée pour envoyer)"
                rows={1}
                className="flex-1 resize-none border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-olive/40 max-h-32 overflow-y-auto"
                style={{ minHeight: '42px' }}
                onInput={e => {
                  const el = e.target as HTMLTextAreaElement
                  el.style.height = 'auto'
                  el.style.height = `${Math.min(el.scrollHeight, 128)}px`
                }}
              />

              <button
                onClick={sendMessage}
                disabled={(!inputText.trim() && !attachedFile) || isSending}
                className={clsx(
                  'flex items-center justify-center w-10 h-10 rounded-xl transition-all shrink-0',
                  inputText.trim() || attachedFile
                    ? 'bg-olive text-white hover:bg-olive-600 shadow-sm'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                )}
              >
                {isSending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-1.5 text-right">Ctrl+Entrée pour envoyer</p>
          </div>
        )}
      </div>
    </div>
  )
}
