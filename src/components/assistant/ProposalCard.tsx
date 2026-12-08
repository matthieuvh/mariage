import { useState } from 'react'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'

export interface AIProposalData {
  id: string
  title: string
  description?: string
  changes: Array<{ field: string; before: string; after: string }>
}

interface ProposalCardProps {
  proposal: AIProposalData
  onApply: (proposal: AIProposalData) => Promise<void>
  onIgnore: (proposalId: string) => void
}

export default function ProposalCard({ proposal, onApply, onIgnore }: ProposalCardProps) {
  const [status, setStatus] = useState<'pending' | 'applying' | 'applied' | 'ignored'>('pending')

  const handleApply = async () => {
    setStatus('applying')
    try {
      await onApply(proposal)
      setStatus('applied')
    } catch {
      setStatus('pending')
    }
  }

  if (status === 'applied') {
    return (
      <div className="border border-green-200 bg-green-50 rounded-xl p-3 flex items-center gap-2 text-sm text-green-700">
        <CheckCircle size={16} />
        Proposition appliquée avec succès
      </div>
    )
  }

  if (status === 'ignored') {
    return null
  }

  return (
    <div className="border border-citron/40 bg-citron/5 rounded-xl p-4 mt-2">
      <p className="text-sm font-semibold text-gray-800 mb-1">{proposal.title}</p>
      {proposal.description && (
        <p className="text-xs text-gray-500 mb-3">{proposal.description}</p>
      )}

      {/* Before/after table */}
      {proposal.changes.length > 0 && (
        <div className="bg-white border border-gray-100 rounded-lg overflow-hidden mb-3">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-3 py-2 text-gray-500 font-medium">Champ</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">Avant</th>
                <th className="text-left px-3 py-2 text-gray-500 font-medium">Après</th>
              </tr>
            </thead>
            <tbody>
              {proposal.changes.map((change, i) => (
                <tr key={i} className="border-b border-gray-50 last:border-0">
                  <td className="px-3 py-2 text-gray-600 font-medium">{change.field}</td>
                  <td className="px-3 py-2 text-red-500 line-through">{change.before}</td>
                  <td className="px-3 py-2 text-green-600 font-medium">{change.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={handleApply}
          disabled={status === 'applying'}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-olive text-white text-xs font-medium rounded-lg hover:bg-olive-600 transition-colors disabled:opacity-60"
        >
          {status === 'applying' ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
          Appliquer
        </button>
        <button
          onClick={() => onIgnore(proposal.id)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-600 text-xs font-medium rounded-lg hover:bg-gray-200 transition-colors"
        >
          <XCircle size={12} />
          Ignorer
        </button>
      </div>
    </div>
  )
}

/** Parse a JSON proposal block from AI response text */
export function parseProposalFromText(text: string): AIProposalData | null {
  const match = text.match(/```json\n([\s\S]*?)\n```/)
  if (!match) return null
  try {
    const parsed = JSON.parse(match[1])
    if (parsed.type === 'proposal' && parsed.title) {
      return {
        id: crypto.randomUUID(),
        title: parsed.title,
        description: parsed.description,
        changes: parsed.changes ?? [],
      }
    }
  } catch {
    // not a valid proposal
  }
  return null
}
