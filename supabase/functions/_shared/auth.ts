import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'

/** Verifies the Bearer JWT from the Authorization header.
 *  Returns the authenticated user_id and a service-role Supabase client.
 *  Throws an error (message used as HTTP 401 body) on any auth failure.
 */
export async function getVerifiedUser(
  req: Request,
): Promise<{ userId: string; supabase: SupabaseClient }> {
  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    throw new Error('Missing or invalid Authorization header')
  }
  const token = authHeader.replace('Bearer ', '').trim()

  // Use the anon client to verify the JWT (Supabase validates it server-side)
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!

  // Verify the token by calling Supabase Auth
  const anonClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })

  const { data: { user }, error } = await anonClient.auth.getUser()
  if (error || !user) {
    throw new Error('Invalid or expired token')
  }

  // Return service-role client for all subsequent DB operations
  const supabase = createClient(supabaseUrl, serviceRoleKey)

  return { userId: user.id, supabase }
}

/** Returns true if userId is a member of weddingId. */
export async function verifyMembership(
  supabase: SupabaseClient,
  userId: string,
  weddingId: string,
): Promise<boolean> {
  const { data, error } = await supabase
    .from('wedding_members')
    .select('id')
    .eq('wedding_id', weddingId)
    .eq('user_id', userId)
    .maybeSingle()

  return !error && data !== null
}

/** Returns role ('admin' | 'member') if userId is a member, null otherwise. */
export async function getMemberRole(
  supabase: SupabaseClient,
  userId: string,
  weddingId: string,
): Promise<'admin' | 'member' | null> {
  const { data, error } = await supabase
    .from('wedding_members')
    .select('role')
    .eq('wedding_id', weddingId)
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !data) return null
  return data.role as 'admin' | 'member'
}
