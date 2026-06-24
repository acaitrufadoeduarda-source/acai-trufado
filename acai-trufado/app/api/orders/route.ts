import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { customerName, customerPhone, productName, summary, deliveryMethod, total, pixCode } = body

  if (!customerName || !customerPhone || !productName || !deliveryMethod) {
    return NextResponse.json({ error: 'Dados incompletos' }, { status: 400 })
  }

  const db = supabaseAdmin()
  const { data, error } = await db
    .from('orders')
    .insert({
      customer_name:   customerName,
      customer_phone:  customerPhone,
      product_name:    productName,
      summary:         summary ?? [],
      delivery_method: deliveryMethod,
      total:           total ?? 0,
      pix_code:        pixCode ?? null,
      status:          'aguardando_pix',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json(data, { status: 201 })
}

export async function GET(req: NextRequest) {
  const pin = req.headers.get('x-admin-pin')
  if (pin !== process.env.ADMIN_PIN) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const db = supabaseAdmin()
  const { data, error } = await db
    .from('orders')
    .select('*')
    .not('status', 'in', '("concluido","cancelado")')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
