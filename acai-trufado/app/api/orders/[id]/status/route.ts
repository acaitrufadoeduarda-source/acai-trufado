import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { OrderStatus } from '@/lib/types'

const VALID: OrderStatus[] = [
  'pendente', 'pago', 'preparando', 'pronto', 'a_caminho', 'entregue', 'cancelado',
]

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  // Proteção simples com PIN admin via header
  const pin = req.headers.get('x-admin-pin')
  if (pin !== (process.env.ADMIN_PIN ?? '1234')) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const body = await req.json()
  const { status, motoboy_lat, motoboy_lng } = body as {
    status: OrderStatus
    motoboy_lat?: number
    motoboy_lng?: number
  }

  if (!VALID.includes(status)) {
    return NextResponse.json({ error: 'Status inválido' }, { status: 400 })
  }

  const update: Record<string, unknown> = { status }
  if (motoboy_lat != null) update.motoboy_lat = motoboy_lat
  if (motoboy_lng != null) update.motoboy_lng = motoboy_lng

  const db = supabaseAdmin()
  const { data, error } = await db
    .from('orders')
    .update(update)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
