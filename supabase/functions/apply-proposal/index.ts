import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { optionsResponse, errorResponse, jsonResponse } from '../_shared/cors.ts'
import { getVerifiedUser, verifyMembership, getMemberRole } from '../_shared/auth.ts'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface RequestBody {
  proposal_id: string
  wedding_id: string
}

type OperationType = 'update' | 'insert' | 'delete'

interface ProposalPayload {
  operation: OperationType
  table: string
  data: Record<string, unknown>
  where?: Record<string, unknown>
}

// ---------------------------------------------------------------------------
// Security: whitelisted tables that AI proposals may touch
// Explicitly excluded: guests (dietary_notes), activity_log, wedding_members, auth.users
// ---------------------------------------------------------------------------
const ALLOWED_TABLES = new Set([
  'tasks',
  'budget_items',
  'vendors',
  'shopping_items',
  'event_schedule',
])

// Fields that must never appear in proposal data (belt-and-suspenders)
const FORBIDDEN_FIELDS = new Set([
  'dietary_notes',
  'user_id',
  'actor_id',
  'applied_by',
  'created_by',
])

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function validatePayload(
  payload: ProposalPayload,
  weddingId: string,
): string | null {
  // Validate operation
  if (!['update', 'insert', 'delete'].includes(payload.operation)) {
    return `Invalid operation: ${payload.operation}`
  }

  // Validate table whitelist
  if (!ALLOWED_TABLES.has(payload.table)) {
    return `Table "${payload.table}" is not allowed for AI proposals`
  }

  // Validate data exists for insert/update
  if (payload.operation !== 'delete' && (!payload.data || typeof payload.data !== 'object')) {
    return 'Missing or invalid data field'
  }

  // Check for forbidden fields
  const dataFields = Object.keys(payload.data ?? {})
  for (const field of dataFields) {
    if (FORBIDDEN_FIELDS.has(field)) {
      return `Field "${field}" is not allowed in AI proposals`
    }
  }

  // For insert: validate wedding_id matches
  if (payload.operation === 'insert') {
    if (
      payload.data.wedding_id &&
      payload.data.wedding_id !== weddingId
    ) {
      return 'proposal data.wedding_id does not match request wedding_id'
    }
  }

  // For update/delete: require a where clause
  if ((payload.operation === 'update' || payload.operation === 'delete') && !payload.where) {
    return 'where clause is required for update and delete operations'
  }

  return null // valid
}

// ---------------------------------------------------------------------------
// Apply operation using service-role (auth already verified above)
// ---------------------------------------------------------------------------
async function applyOperation(
  supabase: Awaited<ReturnType<typeof getVerifiedUser>>['supabase'],
  payload: ProposalPayload,
  weddingId: string,
): Promise<{ record: Record<string, unknown> | null; error: string | null }> {
  const { operation, table, data, where } = payload

  try {
    if (operation === 'insert') {
      // Always inject the correct wedding_id
      const insertData = { ...data, wedding_id: weddingId }

      const { data: result, error } = await supabase
        .from(table)
        .insert(insertData)
        .select()
        .single()

      if (error) return { record: null, error: error.message }
      return { record: result, error: null }
    }

    if (operation === 'update') {
      let query = supabase.from(table).update(data)

      // Apply where clauses
      for (const [col, val] of Object.entries(where!)) {
        query = query.eq(col, val)
      }
      // Always scope to wedding_id for safety
      query = query.eq('wedding_id', weddingId)

      const { data: result, error } = await query.select().single()
      if (error) return { record: null, error: error.message }
      return { record: result, error: null }
    }

    if (operation === 'delete') {
      let query = supabase.from(table).delete()

      for (const [col, val] of Object.entries(where!)) {
        query = query.eq(col, val)
      }
      // Always scope to wedding_id for safety
      query = query.eq('wedding_id', weddingId)

      const { error } = await query
      if (error) return { record: null, error: error.message }
      return { record: null, error: null }
    }

    return { record: null, error: 'Unknown operation' }
  } catch (err) {
    return { record: null, error: (err as Error).message }
  }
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

  const { proposal_id, wedding_id } = body

  if (!proposal_id) return errorResponse('proposal_id is required', 400)
  if (!wedding_id) return errorResponse('wedding_id is required', 400)

  // 3. Check membership
  const role = await getMemberRole(supabase, userId, wedding_id)
  if (!role) return errorResponse('Not a member of this wedding', 401)

  // 4. Load the proposal
  const { data: proposal, error: propError } = await supabase
    .from('ai_proposals')
    .select('id, wedding_id, payload, status')
    .eq('id', proposal_id)
    .eq('wedding_id', wedding_id)
    .maybeSingle()

  if (propError || !proposal) {
    return errorResponse('Proposal not found', 404)
  }

  if (proposal.status !== 'pending') {
    return errorResponse(
      `Proposal is already ${proposal.status} and cannot be applied again`,
      409,
    )
  }

  // 5. Parse and validate payload
  let payload: ProposalPayload
  try {
    payload = typeof proposal.payload === 'string'
      ? JSON.parse(proposal.payload)
      : proposal.payload as ProposalPayload
  } catch {
    return errorResponse('Invalid proposal payload JSON', 400)
  }

  const validationError = validatePayload(payload, wedding_id)
  if (validationError) {
    // Mark proposal as rejected
    await supabase
      .from('ai_proposals')
      .update({ status: 'rejected' })
      .eq('id', proposal_id)

    return errorResponse(`Proposal validation failed: ${validationError}`, 400)
  }

  // 6. Execute the operation
  const { record, error: opError } = await applyOperation(supabase, payload, wedding_id)

  if (opError) {
    console.error('Operation error:', opError)
    return errorResponse(`Failed to apply proposal: ${opError}`, 500)
  }

  // 7. Mark proposal as applied
  const now = new Date().toISOString()
  const { error: updateError } = await supabase
    .from('ai_proposals')
    .update({
      status: 'applied',
      applied_by: userId,
      applied_at: now,
    })
    .eq('id', proposal_id)

  if (updateError) {
    console.error('Failed to update proposal status:', updateError)
    // Don't fail the request — operation succeeded
  }

  // 8. Log activity
  await supabase.from('activity_log').insert({
    wedding_id,
    actor_id: userId,
    action: 'apply_proposal',
    entity_type: payload.table,
    entity_id: (record?.id as string) ?? null,
    safe_summary: `Applied AI proposal ${proposal_id} (${payload.operation} on ${payload.table})`,
  }).catch((err: Error) => console.error('Activity log error:', err))

  return jsonResponse({
    proposal_id,
    status: 'applied',
    operation: payload.operation,
    table: payload.table,
    record,
    applied_at: now,
  })
})
