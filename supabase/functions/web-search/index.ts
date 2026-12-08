import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { optionsResponse, errorResponse, jsonResponse } from '../_shared/cors.ts'
import { getVerifiedUser, verifyMembership } from '../_shared/auth.ts'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface RequestBody {
  query: string
  wedding_id: string
  save_as?: 'vendor' | 'shopping_item' | null
}

interface SearchResult {
  title: string
  url: string
  summary: string
  date: string | null
}

interface WebSearchResponse {
  results: SearchResult[]
  answer: string
  save_as?: 'vendor' | 'shopping_item' | null
  suggested_data?: Record<string, unknown>
}

// ---------------------------------------------------------------------------
// Parse OpenAI Responses API output
// ---------------------------------------------------------------------------
function parseWebSearchOutput(
  output: Array<Record<string, unknown>>,
): { answer: string; results: SearchResult[] } {
  const results: SearchResult[] = []
  let answer = ''

  for (const item of output) {
    if (item.type === 'message') {
      // Extract answer text from message content
      const content = item.content as Array<Record<string, unknown>>
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block.type === 'output_text' || block.type === 'text') {
            answer += (block.text as string) ?? ''
          }
          // Annotations contain web search citations
          if (block.type === 'output_text' && Array.isArray(block.annotations)) {
            for (const ann of block.annotations as Array<Record<string, unknown>>) {
              if (ann.type === 'url_citation') {
                results.push({
                  title: (ann.title as string) ?? 'Sans titre',
                  url: (ann.url as string) ?? '',
                  summary: (ann.quoted_text as string) ?? '',
                  date: null,
                })
              }
            }
          }
        }
      }
    }
  }

  return { answer: answer.trim(), results }
}

// ---------------------------------------------------------------------------
// Build suggested save data for vendor / shopping_item
// ---------------------------------------------------------------------------
function buildSuggestedData(
  saveAs: 'vendor' | 'shopping_item',
  query: string,
  results: SearchResult[],
  weddingId: string,
): Record<string, unknown> {
  const firstResult = results[0]

  if (saveAs === 'vendor') {
    return {
      wedding_id: weddingId,
      name: firstResult?.title ?? query,
      website: firstResult?.url ?? null,
      category: 'autre',
      status: 'to_contact',
      notes: firstResult?.summary ?? null,
      source_url: firstResult?.url ?? null,
    }
  }

  // shopping_item
  return {
    wedding_id: weddingId,
    label: query,
    category: 'autre',
    kind: 'buy',
    quantity: 1,
    unit_price_cents: 0,
    url: firstResult?.url ?? null,
    notes: firstResult?.summary ?? null,
  }
}

// ---------------------------------------------------------------------------
// Safety: strip any potential PII patterns from query before sending
// ---------------------------------------------------------------------------
function sanitizeQuery(query: string): string {
  // Remove anything that looks like a name + dietary note pattern
  // This is a belt-and-suspenders guard; RLS + membership check is the main barrier
  return query
    .replace(/allergi[eé][^.]*\./gi, '')
    .replace(/régime[^.]*\./gi, '')
    .trim()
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

  // 2. Parse and validate body
  let body: RequestBody
  try {
    body = await req.json()
  } catch {
    return errorResponse('Invalid JSON body', 400)
  }

  const { query, wedding_id, save_as } = body

  if (!query || typeof query !== 'string') {
    return errorResponse('query is required', 400)
  }
  if (query.trim().length === 0) {
    return errorResponse('query cannot be empty', 400)
  }
  if (query.length > 500) {
    return errorResponse('query exceeds 500 characters', 400)
  }
  if (!wedding_id) {
    return errorResponse('wedding_id is required', 400)
  }

  // 3. Check membership
  const isMember = await verifyMembership(supabase, userId, wedding_id)
  if (!isMember) return errorResponse('Not a member of this wedding', 401)

  // 4. Sanitize query to remove any PII
  const safeQuery = sanitizeQuery(query)

  // 5. Call OpenAI Responses API with web search tool
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY')
  if (!openaiApiKey) return errorResponse('AI service not configured', 503)

  let openaiResp: Response
  try {
    openaiResp = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        tools: [{ type: 'web_search_preview' }],
        input: `Tu recherches des informations pour l'organisation d'un mariage en Belgique à thème italien. Réponds en français.

Recherche: ${safeQuery}

Fournis une réponse concise avec les résultats les plus pertinents.`,
      }),
    })
  } catch {
    return errorResponse('AI service unavailable', 503)
  }

  if (!openaiResp.ok) {
    const errText = await openaiResp.text().catch(() => '')
    console.error('OpenAI Responses API error:', openaiResp.status, errText)

    // If web search tool not available on this model, fallback to chat completions
    if (openaiResp.status === 400 || openaiResp.status === 404) {
      return fallbackToChat(openaiApiKey, safeQuery, wedding_id, save_as, userId, supabase, query)
    }
    return errorResponse('AI service error', 503)
  }

  const openaiData = await openaiResp.json()
  const output = openaiData.output as Array<Record<string, unknown>> ?? []
  const { answer, results } = parseWebSearchOutput(output)

  // 6. Build response
  const response: WebSearchResponse = { results, answer }

  if (save_as) {
    response.save_as = save_as
    response.suggested_data = buildSuggestedData(save_as, query, results, wedding_id)
  }

  // 7. Log activity (safe — query only, no results PII)
  supabase.from('activity_log').insert({
    wedding_id,
    actor_id: userId,
    action: 'web_search',
    entity_type: null,
    entity_id: null,
    safe_summary: `Web search: "${safeQuery.substring(0, 100)}"`,
  }).catch((err: Error) => console.error('Activity log error:', err))

  return jsonResponse(response)
})

// ---------------------------------------------------------------------------
// Fallback: use chat completions without web search (graceful degradation)
// ---------------------------------------------------------------------------
async function fallbackToChat(
  apiKey: string,
  safeQuery: string,
  weddingId: string,
  saveAs: 'vendor' | 'shopping_item' | null | undefined,
  userId: string,
  supabase: Awaited<ReturnType<typeof getVerifiedUser>>['supabase'],
  originalQuery: string,
): Promise<Response> {
  let fallbackResp: Response
  try {
    fallbackResp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'Tu aides à organiser un mariage en Belgique à thème italien. Réponds en français. Note: tu n\'as pas accès au web en temps réel pour cette requête.',
          },
          {
            role: 'user',
            content: `Recherche: ${safeQuery}\n\nFournis les informations que tu connais sur ce sujet. Précise que les données peuvent ne pas être à jour.`,
          },
        ],
        max_tokens: 1000,
        temperature: 0.5,
      }),
    })
  } catch {
    return errorResponse('AI service unavailable', 503)
  }

  if (!fallbackResp.ok) {
    return errorResponse('AI service error', 503)
  }

  const data = await fallbackResp.json()
  const answer = data.choices?.[0]?.message?.content ?? ''

  const response: WebSearchResponse = {
    results: [],
    answer: `[Réponse sans recherche web en temps réel]\n\n${answer}`,
    ...(saveAs ? { save_as: saveAs, suggested_data: { wedding_id: weddingId, label: originalQuery } } : {}),
  }

  supabase.from('activity_log').insert({
    wedding_id: weddingId,
    actor_id: userId,
    action: 'web_search_fallback',
    entity_type: null,
    entity_id: null,
    safe_summary: `Web search fallback: "${safeQuery.substring(0, 100)}"`,
  }).catch((err: Error) => console.error('Activity log error:', err))

  return jsonResponse(response)
}
