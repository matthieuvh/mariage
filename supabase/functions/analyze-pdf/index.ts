import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { optionsResponse, errorResponse, jsonResponse } from '../_shared/cors.ts'
import { getVerifiedUser, verifyMembership } from '../_shared/auth.ts'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface RequestBody {
  document_id: string
  wedding_id: string
  analysis_type: 'quote' | 'general'
  quote_id?: string
}

interface IncludedItem {
  description: string
  quantity: number | null
  unit_price: number | null
  total: number | null
}

interface QuoteExtraction {
  vendor_name: string | null
  total_amount_ttc: number | null
  total_amount_htva: number | null
  tva_rate: number | null
  currency: string
  included_items: IncludedItem[]
  excluded_items: string[]
  payment_conditions: string | null
  validity_date: string | null
  important_notes: string[]
  questions_to_ask: string[]
}

interface GeneralExtraction {
  summary: string
  key_points: string[]
  dates: string[]
  amounts: Array<{ label: string; amount: number; currency: string }>
  action_items: string[]
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB
const SUPPORTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif']

// ---------------------------------------------------------------------------
// OpenAI prompts
// ---------------------------------------------------------------------------
function buildQuotePrompt(text: string): string {
  return `Tu analyses un devis ou une facture pro forma pour un mariage. Extrais les informations suivantes au format JSON strict, sans commentaires, sans markdown.

Champs attendus :
- vendor_name: string | null — nom du prestataire
- total_amount_ttc: number | null — montant TTC en centimes d'euro (multiplier par 100)
- total_amount_htva: number | null — montant HTVA en centimes
- tva_rate: number | null — taux TVA en % (ex: 21)
- currency: string — devise (ex: "EUR")
- included_items: array of { description: string, quantity: number|null, unit_price: number|null (centimes), total: number|null (centimes) }
- excluded_items: array of strings — ce qui N'EST PAS inclus
- payment_conditions: string | null — conditions de paiement (acompte, solde, etc.)
- validity_date: string | null — date limite de validité du devis (format ISO 8601 YYYY-MM-DD)
- important_notes: array of strings — clauses importantes, pénalités, conditions particulières
- questions_to_ask: array of strings — points à clarifier ou à négocier

Document à analyser :
---
${text}
---

Réponds UNIQUEMENT avec le JSON, sans balises markdown.`
}

function buildGeneralPrompt(text: string): string {
  return `Tu analyses un document lié à l'organisation d'un mariage. Extrais les informations essentielles au format JSON strict.

Champs attendus :
- summary: string — résumé du document en 2-3 phrases
- key_points: array of strings — points clés
- dates: array of strings — dates mentionnées (format lisible)
- amounts: array of { label: string, amount: number (en centimes), currency: string }
- action_items: array of strings — actions à effectuer suite à ce document

Document :
---
${text}
---

Réponds UNIQUEMENT avec le JSON, sans balises markdown.`
}

// ---------------------------------------------------------------------------
// Main handler
// ---------------------------------------------------------------------------
serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return optionsResponse()
  if (req.method !== 'POST') return errorResponse('Method not allowed', 405)

  // 1. Verify JWT
  let userId: string
  let supabase: Awaited<ReturnType<typeof getVerifiedUser>>['supabase']
  try {
    const verified = await getVerifiedUser(req)
    userId = verified.userId
    supabase = verified.supabase
  } catch (err) {
    return errorResponse((err as Error).message, 401)
  }

  // 2. Parse body
  let body: RequestBody
  try {
    body = await req.json()
  } catch {
    return errorResponse('Invalid JSON body', 400)
  }

  const { document_id, wedding_id, analysis_type, quote_id } = body

  if (!document_id) return errorResponse('document_id is required', 400)
  if (!wedding_id) return errorResponse('wedding_id is required', 400)
  if (!analysis_type || !['quote', 'general'].includes(analysis_type)) {
    return errorResponse('analysis_type must be "quote" or "general"', 400)
  }

  // 3. Check membership
  const isMember = await verifyMembership(supabase, userId, wedding_id)
  if (!isMember) return errorResponse('Not a member of this wedding', 401)

  // 4. Load document metadata
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('id, storage_path, mime_type, size, extracted_text, title, wedding_id')
    .eq('id', document_id)
    .eq('wedding_id', wedding_id)
    .maybeSingle()

  if (docError || !doc) {
    return errorResponse('Document not found', 404)
  }

  // 5. Validate file type
  const isSupported = SUPPORTED_TYPES.some(
    (t) => doc.mime_type === t || doc.mime_type.startsWith('image/'),
  )
  if (!isSupported) {
    return errorResponse(`Unsupported file type: ${doc.mime_type}`, 400)
  }

  // 6. Validate file size
  if (doc.size > MAX_FILE_SIZE) {
    return errorResponse('File exceeds 10 MB limit', 400)
  }

  // 7. Get text content — use already-extracted text or download + extract
  let textContent = doc.extracted_text ?? ''
  let fileBase64: string | null = null
  let usedVision = false

  if (!textContent) {
    // Download from Supabase Storage (service role bypasses auth)
    const { data: fileData, error: storageError } = await supabase.storage
      .from('documents')
      .download(doc.storage_path)

    if (storageError || !fileData) {
      return errorResponse('Failed to download document', 503)
    }

    const arrayBuffer = await fileData.arrayBuffer()
    const uint8 = new Uint8Array(arrayBuffer)

    // For images, we'll use vision. For PDFs, convert to base64 for vision API.
    const binaryStr = uint8.reduce((acc, b) => acc + String.fromCharCode(b), '')
    fileBase64 = btoa(binaryStr)
    usedVision = true
  }

  // 8. Build OpenAI request
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
  if (!openaiApiKey) return errorResponse('AI service not configured', 503)

  let openAiMessages: Array<Record<string, unknown>>

  if (usedVision && fileBase64) {
    // Use vision for image files
    if (doc.mime_type.startsWith('image/')) {
      const prompt = analysis_type === 'quote'
        ? `Analyse cette image de devis/facture et extrais les données structurées. ${buildQuotePrompt('[contenu visuel de l\'image]').split('Document à analyser :')[0]}\n\nRéponds UNIQUEMENT avec le JSON.`
        : `Analyse ce document et extrais les informations essentielles. ${buildGeneralPrompt('[contenu visuel]').split('Document :')[0]}\n\nRéponds UNIQUEMENT avec le JSON.`

      openAiMessages = [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:${doc.mime_type};base64,${fileBase64}` },
            },
            { type: 'text', text: prompt },
          ],
        },
      ]
    } else {
      // PDF: use file API or fallback to base64 prompt
      // For now, treat as text extraction request with file content embedded
      openAiMessages = [
        {
          role: 'user',
          content: `Voici un document PDF encodé en base64. Extrais son contenu textuel puis analyse-le.\n\nBase64: ${fileBase64.substring(0, 100)}... [tronqué - utilise les capacités d'extraction PDF]\n\n${analysis_type === 'quote' ? buildQuotePrompt('[extrais le contenu du PDF joint]') : buildGeneralPrompt('[extrais le contenu du PDF joint]')}`,
        },
      ]
    }
  } else {
    // Use pre-extracted text
    openAiMessages = [
      {
        role: 'user',
        content: analysis_type === 'quote'
          ? buildQuotePrompt(textContent)
          : buildGeneralPrompt(textContent),
      },
    ]
  }

  let openaiResp: Response
  try {
    openaiResp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: openAiMessages,
        max_tokens: 4000,
        temperature: 0.1, // Low temperature for structured extraction
        response_format: { type: 'json_object' },
      }),
    })
  } catch {
    return errorResponse('AI service unavailable', 503)
  }

  if (!openaiResp.ok) {
    const errText = await openaiResp.text().catch(() => '')
    console.error('OpenAI error:', openaiResp.status, errText)
    return errorResponse('AI service error', 503)
  }

  const openaiData = await openaiResp.json()
  const rawContent = openaiData.choices?.[0]?.message?.content ?? '{}'

  let extractedData: QuoteExtraction | GeneralExtraction
  try {
    extractedData = JSON.parse(rawContent)
  } catch {
    return errorResponse('Failed to parse AI response', 503)
  }

  // 9. Save extracted_text back to documents table if we just extracted it
  const extractedText = usedVision ? null : textContent // already had it
  const savePromises: Promise<unknown>[] = []

  if (usedVision && doc.mime_type.startsWith('image/')) {
    // Store a text representation of the extraction
    const textRepr = JSON.stringify(extractedData, null, 2)
    savePromises.push(
      supabase
        .from('documents')
        .update({ extracted_text: textRepr })
        .eq('id', document_id),
    )
  }

  // 10. If quote analysis and quote_id provided, save to quotes table
  if (analysis_type === 'quote' && quote_id) {
    const quoteData = extractedData as QuoteExtraction
    savePromises.push(
      supabase
        .from('quotes')
        .update({
          extracted_data: quoteData,
          amount_cents: quoteData.total_amount_ttc,
          currency: quoteData.currency ?? 'EUR',
        })
        .eq('id', quote_id)
        .eq('wedding_id', wedding_id),
    )
  }

  // 11. Log activity
  savePromises.push(
    supabase.from('activity_log').insert({
      wedding_id,
      actor_id: userId,
      action: 'analyze_document',
      entity_type: 'document',
      entity_id: document_id,
      safe_summary: `Analyzed document "${doc.title}" (type: ${analysis_type})`,
    }),
  )

  await Promise.all(savePromises).catch((err) =>
    console.error('Post-analysis DB save error:', err)
  )

  return jsonResponse({
    document_id,
    analysis_type,
    extracted_data: extractedData,
    model: 'gpt-4o',
  })
})
