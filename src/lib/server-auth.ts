import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

type AuthOk   = { user: { id: string; email?: string }; errorResponse: null }
type AuthFail = { user: null; errorResponse: Response }
type AuthResult = AuthOk | AuthFail

export async function requireAuth(req: Request): Promise<AuthResult> {
  // Bearer token — llamadas cross-origin o desde apps externas
  const authHeader = req.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7)
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token)
    if (!error && user) return { user, errorResponse: null }
  }

  // Cookie de sesión — same-origin
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { user } } = await supabase.auth.getUser()
  if (user) return { user, errorResponse: null }

  return {
    user: null,
    errorResponse: new Response(JSON.stringify({ error: 'No autorizado' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    }),
  }
}

export { supabaseAdmin }
