import { useState, useRef } from 'react'
import { X, Upload, AlertCircle, CheckCircle2 } from 'lucide-react'
import type { RsvpStatus, AgeGroup } from './guestTypes'
import { RSVP_LABELS, AGE_GROUP_LABELS } from './guestTypes'
import type { CreateGuestInput } from './useGuests'

interface ParsedRow {
  first_name: string
  last_name: string
  household: string | null
  age_group: AgeGroup
  rsvp: RsvpStatus
}

interface CsvImportModalProps {
  open: boolean
  onClose: () => void
  onConfirm: (guests: Omit<CreateGuestInput, 'wedding_id'>[]) => Promise<void>
}

function parseRsvp(val: string): RsvpStatus {
  const v = val.toLowerCase().trim()
  if (v === 'confirmé' || v === 'confirme' || v === 'confirmed') return 'confirmed'
  if (v === 'refusé' || v === 'refuse' || v === 'declined') return 'declined'
  if (v === 'peut-être' || v === 'peut etre' || v === 'maybe') return 'maybe'
  return 'pending'
}

function parseAgeGroup(val: string): AgeGroup {
  const v = val.toLowerCase().trim()
  if (v === 'enfant' || v === 'child') return 'child'
  return 'adult'
}

function parseName(full: string): { first_name: string; last_name: string } {
  const parts = full.trim().split(/\s+/)
  if (parts.length === 1) return { first_name: parts[0], last_name: '' }
  return { first_name: parts[0], last_name: parts.slice(1).join(' ') }
}

function parseCsv(text: string): ParsedRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return []

  // Detect separator (semicolon or comma)
  const sep = lines[0].includes(';') ? ';' : ','

  // Skip header
  const rows: ParsedRow[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map((c) => c.replace(/^"(.*)"$/, '$1').trim())
    if (cols.length < 1) continue

    // Expected: Nom, Foyer, Type (adulte/enfant), RSVP
    const nomRaw = cols[0] ?? ''
    const foyer = cols[1]?.trim() || null
    const typeRaw = cols[2] ?? 'adulte'
    const rsvpRaw = cols[3] ?? 'en attente'

    if (!nomRaw) continue

    const { first_name, last_name } = parseName(nomRaw)
    rows.push({
      first_name,
      last_name,
      household: foyer,
      age_group: parseAgeGroup(typeRaw),
      rsvp: parseRsvp(rsvpRaw),
    })
  }
  return rows
}

export default function CsvImportModal({ open, onClose, onConfirm }: CsvImportModalProps) {
  const [parsed, setParsed] = useState<ParsedRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  if (!open) return null

  const handleFile = (file: File) => {
    if (!file.name.match(/\.csv$/i)) {
      setError('Le fichier doit être au format .csv')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      try {
        const rows = parseCsv(text)
        if (rows.length === 0) {
          setError('Aucune ligne valide trouvée dans le fichier.')
        } else {
          setParsed(rows)
          setError(null)
        }
      } catch {
        setError("Erreur lors de l'analyse du fichier.")
      }
    }
    reader.readAsText(file, 'UTF-8')
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleConfirm = async () => {
    setIsImporting(true)
    try {
      await onConfirm(parsed.map((r) => ({
        name: `${r.first_name} ${r.last_name}`.trim(),
        household: r.household,
        age_group: r.age_group,
        rsvp: r.rsvp,
      })))
      onClose()
      setParsed([])
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-semibold text-gray-900">Importer des invités (CSV)</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={18} className="text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Format info */}
          <div className="bg-olive-50 border border-olive-100 rounded-xl p-4">
            <p className="text-sm font-medium text-olive-800 mb-2">Format attendu</p>
            <code className="text-xs text-olive-700 font-mono block">
              Nom,Foyer,Type (adulte/enfant),RSVP (en attente/confirmé/refusé/peut-être)
            </code>
            <p className="text-xs text-olive-600 mt-2">Séparateur : virgule ou point-virgule. Première ligne = en-tête (ignorée).</p>
          </div>

          {/* Drop zone */}
          {parsed.length === 0 && (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-olive/40 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={32} className="mx-auto mb-3 text-gray-300" />
              <p className="text-sm font-medium text-gray-600">Glissez votre fichier CSV ici</p>
              <p className="text-xs text-gray-400 mt-1">ou cliquez pour parcourir</p>
              <input
                ref={fileRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-100 rounded-xl p-4">
              <AlertCircle size={16} className="shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Preview */}
          {parsed.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 size={16} className="text-green-500" />
                <p className="text-sm font-medium text-gray-700">
                  {parsed.length} invité{parsed.length !== 1 ? 's' : ''} prêt{parsed.length !== 1 ? 's' : ''} à importer
                </p>
                <button
                  onClick={() => { setParsed([]); if (fileRef.current) fileRef.current.value = '' }}
                  className="ml-auto text-xs text-gray-400 hover:text-gray-600"
                >
                  Changer de fichier
                </button>
              </div>
              <div className="border border-gray-100 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      {['Prénom', 'Nom', 'Foyer', 'Type', 'RSVP'].map((h) => (
                        <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-gray-500">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
                    {parsed.slice(0, 50).map((row, i) => (
                      <tr key={i} className="hover:bg-gray-50/50">
                        <td className="px-3 py-2 text-gray-800">{row.first_name}</td>
                        <td className="px-3 py-2 text-gray-800">{row.last_name}</td>
                        <td className="px-3 py-2 text-gray-500">{row.household ?? '—'}</td>
                        <td className="px-3 py-2 text-gray-500">{AGE_GROUP_LABELS[row.age_group]}</td>
                        <td className="px-3 py-2">
                          <span className="text-xs">{RSVP_LABELS[row.rsvp]}</span>
                        </td>
                      </tr>
                    ))}
                    {parsed.length > 50 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-2 text-xs text-gray-400 text-center">
                          … et {parsed.length - 50} autre{parsed.length - 50 !== 1 ? 's' : ''}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 px-6 py-4 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleConfirm}
            disabled={parsed.length === 0 || isImporting}
            className="flex-1 btn-primary text-sm disabled:opacity-50"
          >
            {isImporting ? 'Import en cours…' : `Importer ${parsed.length} invité${parsed.length !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  )
}
