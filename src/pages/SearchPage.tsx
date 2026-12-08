import { useState, useCallback, useEffect, useRef } from 'react'
import { Search, X, Clock, Lightbulb, Loader2 } from 'lucide-react'
import { clsx } from 'clsx'
import { useGlobalSearch, useRecentSearches, type EntityType } from '../components/search/useGlobalSearch'
import SearchResultGroup from '../components/search/SearchResultGroup'

const ALL_TYPES: EntityType[] = ['tasks', 'budget_items', 'vendors', 'shopping_items', 'documents', 'guests']

const TYPE_LABELS: Record<EntityType, string> = {
  tasks: 'Tâches',
  budget_items: 'Budget',
  vendors: 'Prestataires',
  shopping_items: 'Achats',
  documents: 'Documents',
  guests: 'Invités',
}

const SEARCH_TIPS = [
  'Recherchez un prestataire par nom ou contact',
  'Trouvez des tâches par mot-clé dans le titre',
  'Cherchez des invités par nom ou groupe de famille',
  'Retrouvez des postes budgétaires par catégorie',
]

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [enabledTypes, setEnabledTypes] = useState<EntityType[]>(ALL_TYPES)
  const inputRef = useRef<HTMLInputElement>(null)
  const { recents, addRecent, clearRecents } = useRecentSearches()

  // Debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query)
      if (query.trim().length >= 2) addRecent(query.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [query]) // addRecent is stable

  const { data: results = [], isFetching } = useGlobalSearch(debouncedQuery, enabledTypes)

  // Group results by type
  const grouped = ALL_TYPES.reduce((acc, type) => {
    const items = results.filter(r => r.entityType === type)
    if (items.length > 0) acc[type] = items
    return acc
  }, {} as Record<EntityType, typeof results>)

  const totalCount = results.length

  const toggleType = useCallback((type: EntityType) => {
    setEnabledTypes(prev =>
      prev.includes(type)
        ? prev.length > 1 ? prev.filter(t => t !== type) : prev
        : [...prev, type]
    )
  }, [])

  const handleRecentClick = (q: string) => {
    setQuery(q)
    inputRef.current?.focus()
  }

  const showEmpty = debouncedQuery.length >= 2 && !isFetching && totalCount === 0
  const showResults = debouncedQuery.length >= 2 && totalCount > 0
  const showRecents = !debouncedQuery && recents.length > 0
  const showTips = !debouncedQuery && recents.length === 0

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100 bg-white shrink-0">
        <h1 className="font-serif text-2xl font-bold text-gray-900 mb-3">Recherche globale</h1>

        {/* Search input */}
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher dans toute l'application…"
            autoFocus
            className="w-full pl-10 pr-10 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-olive/40 focus:border-olive/40 bg-white shadow-sm"
          />
          {query && (
            <button
              onClick={() => { setQuery(''); setDebouncedQuery('') }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Filters row */}
      <div className="flex gap-2 px-6 py-2.5 border-b border-gray-100 bg-white overflow-x-auto shrink-0">
        <button
          onClick={() => setEnabledTypes(ALL_TYPES)}
          className={clsx(
            'px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all shrink-0',
            enabledTypes.length === ALL_TYPES.length
              ? 'bg-olive text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          )}
        >
          Tout
        </button>
        {ALL_TYPES.map(type => (
          <button
            key={type}
            onClick={() => toggleType(type)}
            className={clsx(
              'px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all shrink-0',
              enabledTypes.includes(type)
                ? 'bg-olive/10 text-olive border border-olive/20'
                : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
            )}
          >
            {TYPE_LABELS[type]}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Loading */}
        {isFetching && debouncedQuery.length >= 2 && (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={20} className="animate-spin text-olive" />
          </div>
        )}

        {/* Results */}
        {showResults && !isFetching && (
          <div>
            <div className="px-4 py-2 bg-ecru/30 border-b border-gray-100">
              <p className="text-xs text-gray-500">
                <strong>{totalCount}</strong> résultat{totalCount !== 1 ? 's' : ''} pour « {debouncedQuery} »
              </p>
            </div>
            {ALL_TYPES.filter(t => grouped[t]).map(type => (
              <SearchResultGroup
                key={type}
                entityType={type}
                results={grouped[type]}
                query={debouncedQuery}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {showEmpty && !isFetching && (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="w-14 h-14 bg-ecru rounded-full flex items-center justify-center mb-4">
              <Search size={24} className="text-olive/60" />
            </div>
            <p className="text-gray-700 font-medium">Aucun résultat</p>
            <p className="text-sm text-gray-400 mt-1">
              Aucun élément ne correspond à « {debouncedQuery} »
            </p>
            <div className="mt-4 p-4 bg-ecru/40 rounded-xl text-left max-w-sm">
              <p className="text-xs font-medium text-gray-600 mb-2">Conseils :</p>
              <ul className="space-y-1">
                <li className="text-xs text-gray-500">• Vérifiez l'orthographe</li>
                <li className="text-xs text-gray-500">• Essayez des termes plus courts</li>
                <li className="text-xs text-gray-500">• Désactivez certains filtres</li>
              </ul>
            </div>
          </div>
        )}

        {/* Recent searches */}
        {showRecents && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-sm font-medium text-gray-600">
                <Clock size={14} />
                Recherches récentes
              </div>
              <button
                onClick={clearRecents}
                className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                Effacer
              </button>
            </div>
            <div className="space-y-1">
              {recents.map((r, i) => (
                <button
                  key={i}
                  onClick={() => handleRecentClick(r)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 text-left transition-colors group"
                >
                  <Clock size={13} className="text-gray-300 shrink-0" />
                  <span className="text-sm text-gray-600 group-hover:text-gray-900">{r}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tips */}
        {showTips && (
          <div className="p-6">
            <div className="flex items-center gap-2 mb-4 text-sm font-medium text-gray-600">
              <Lightbulb size={15} className="text-citron" />
              Astuces de recherche
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SEARCH_TIPS.map((tip, i) => (
                <div key={i} className="bg-ecru/50 rounded-lg p-3">
                  <p className="text-sm text-gray-600">{tip}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Minimum chars hint */}
        {query.length === 1 && (
          <div className="text-center py-8">
            <p className="text-sm text-gray-400">Saisissez au moins 2 caractères…</p>
          </div>
        )}
      </div>
    </div>
  )
}
