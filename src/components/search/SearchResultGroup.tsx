import { useNavigate } from 'react-router-dom'
import {
  CheckSquare, CreditCard, Users, ShoppingCart, FileText, UserCheck, ChevronRight
} from 'lucide-react'
import type { EntityType, SearchResult } from './useGlobalSearch'

const ENTITY_CONFIG: Record<EntityType, { label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = {
  tasks: { label: 'Tâches', icon: CheckSquare },
  budget_items: { label: 'Budget', icon: CreditCard },
  vendors: { label: 'Prestataires', icon: Users },
  shopping_items: { label: 'Achats', icon: ShoppingCart },
  documents: { label: 'Documents', icon: FileText },
  guests: { label: 'Invités', icon: UserCheck },
}

function highlightMatch(text: string, query: string) {
  if (!query || !text) return text
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return text.slice(0, 80)
  const start = Math.max(0, idx - 20)
  const end = Math.min(text.length, idx + query.length + 40)
  return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '')
}

interface SearchResultGroupProps {
  entityType: EntityType
  results: SearchResult[]
  query: string
  onNavigate?: () => void
}

export default function SearchResultGroup({ entityType, results, query, onNavigate }: SearchResultGroupProps) {
  const navigate = useNavigate()
  const config = ENTITY_CONFIG[entityType]
  const Icon = config.icon

  const handleClick = (result: SearchResult) => {
    navigate(result.path, { state: { highlightId: result.id } })
    onNavigate?.()
  }

  return (
    <div>
      <div className="flex items-center gap-2 px-4 py-2 bg-ecru/60 border-y border-gray-100">
        <Icon size={13} className="text-olive" />
        <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">{config.label}</span>
        <span className="text-xs text-gray-400">({results.length})</span>
      </div>

      <div>
        {results.map(result => (
          <button
            key={result.id}
            onClick={() => handleClick(result)}
            className="w-full flex items-start gap-3 px-4 py-3 hover:bg-olive/5 transition-colors text-left border-b border-gray-50 group"
          >
            <div className="mt-0.5 shrink-0 w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center group-hover:bg-olive/10 transition-colors">
              <Icon size={13} className="text-gray-400 group-hover:text-olive" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{result.title}</p>
              {result.subtitle && (
                <p className="text-xs text-gray-400 truncate mt-0.5">{result.subtitle}</p>
              )}
              {result.highlight && (
                <p className="text-xs text-gray-500 mt-0.5 italic line-clamp-1">
                  {highlightMatch(result.highlight, query)}
                </p>
              )}
            </div>
            <ChevronRight size={14} className="text-gray-300 shrink-0 mt-1 group-hover:text-olive transition-colors" />
          </button>
        ))}
      </div>
    </div>
  )
}
