import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const USERS: Record<string, { email: string; passwordEnvKey: string }> = {
  matthieu: {
    email: 'matthieu@dolcevita.local',
    passwordEnvKey: 'MATTHIEU_PASSWORD',
  },
  stephanie: {
    email: 'stephanie@dolcevita.local',
    passwordEnvKey: 'STEPHANIE_PASSWORD',
  },
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { user } = await req.json()

    const userConfig = USERS[user as string]
    if (!userConfig) {
      return new Response(JSON.stringify({ error: 'Unknown user' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const password = Deno.env.get(userConfig.passwordEnvKey)
    if (!password) {
      return new Response(JSON.stringify({ error: 'Server misconfiguration' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
    )

    const { data, error } = await supabase.auth.signInWithPassword({
      email: userConfig.email,
      password,
    })

    if (error || !data.session) {
      return new Response(JSON.stringify({ error: 'Authentication failed' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    return new Response(
      JSON.stringify({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        expires_in: data.session.expires_in,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  } catch {
    return new Response(JSON.stringify({ error: 'Bad request' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
