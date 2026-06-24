import { createClient, SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL  ?? ''
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

// Cliente público (browser) — criado apenas quando url está disponível
let _supabase: SupabaseClient | null = null
export function getSupabase() {
  if (!url) return null
  if (!_supabase) _supabase = createClient(url, key)
  return _supabase
}

// Atalho nomeado para uso no TrackingModal
export const supabase = {
  channel: (name: string) => getSupabase()?.channel(name) ?? ({
    on: () => ({ subscribe: () => ({}) }),
    subscribe: () => ({}),
  } as unknown as ReturnType<SupabaseClient['channel']>),
  removeChannel: (ch: unknown) => getSupabase()?.removeChannel(ch as Parameters<SupabaseClient['removeChannel']>[0]),
}

// Cliente com service_role — use apenas em Server Components / API Routes
export function supabaseAdmin() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url)        throw new Error('NEXT_PUBLIC_SUPABASE_URL não configurada')
  if (!serviceKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY não configurada')
  return createClient(url, serviceKey)
}
