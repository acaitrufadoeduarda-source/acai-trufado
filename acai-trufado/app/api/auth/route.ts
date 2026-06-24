import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
  const { email, password } = await req.json()

  const adminEmail    = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminEmail || !adminPassword) {
    return NextResponse.json({ error: 'Servidor não configurado' }, { status: 500 })
  }

  const emailOk    = email?.toLowerCase().trim() === adminEmail.toLowerCase().trim()
  const passwordOk = password === adminPassword

  if (!emailOk || !passwordOk) {
    // Delay para dificultar brute force
    await new Promise(r => setTimeout(r, 400))
    return NextResponse.json({ error: 'Credenciais inválidas' }, { status: 401 })
  }

  // Token simples baseado em HMAC — válido por 12h
  const secret    = process.env.ADMIN_PASSWORD + '_acai_secret'
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 12
  const payload   = `${expiresAt}`
  const token     = crypto.createHmac('sha256', secret).update(payload).digest('hex') + '.' + payload

  return NextResponse.json({ token })
}

// Valida token (exportada para reutilizar em outras rotas)
export function validateAdminToken(token: string | null): boolean {
  if (!token) return false
  try {
    const [hash, expiresAt] = token.split('.')
    if (!hash || !expiresAt) return false
    if (parseInt(expiresAt) < Math.floor(Date.now() / 1000)) return false
    const secret   = process.env.ADMIN_PASSWORD + '_acai_secret'
    const expected = crypto.createHmac('sha256', secret).update(expiresAt).digest('hex')
    return hash === expected
  } catch {
    return false
  }
}
