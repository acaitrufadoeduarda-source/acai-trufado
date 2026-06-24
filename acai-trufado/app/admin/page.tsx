'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Order, OrderStatus, STATUS_LABEL } from '@/lib/types'

const C = {
  bg:      '#0c011e',
  card:    'rgba(46,10,85,0.8)',
  primary: '#e91e8c',
  gold:    '#f5a623',
  muted:   'rgba(230,185,255,0.72)',
  soft:    'rgba(220,170,255,0.48)',
  border:  'rgba(233,30,140,0.22)',
  glow:    'rgba(233,30,140,0.35)',
}

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pendente:   'pago',
  pago:       'preparando',
  preparando: 'pronto',
  pronto:     'a_caminho',
  a_caminho:  'entregue',
}

const STATUS_COLOR: Partial<Record<OrderStatus, string>> = {
  pendente:   '#f59e0b',
  pago:       '#10b981',
  preparando: '#e91e8c',
  pronto:     '#8b5cf6',
  a_caminho:  '#3b82f6',
  entregue:   '#6b7280',
  cancelado:  '#ef4444',
}

export default function AdminPage() {
  const [pin,     setPin]     = useState('')
  const [auth,    setAuth]    = useState(false)
  const [orders,  setOrders]  = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const [msg,     setMsg]     = useState('')
  const [gpsId,   setGpsId]   = useState<string | null>(null)
  const [lat,     setLat]     = useState('')
  const [lng,     setLng]     = useState('')
  const pinRef = useRef(pin)
  pinRef.current = pin

  /* ── Carrega pedidos ativos ──────────────────────────────────── */
  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders', { headers: { 'x-admin-pin': pinRef.current } })
      if (!res.ok) { setAuth(false); return }
      setOrders(await res.json())
    } catch { /* rede */ }
  }, [])

  useEffect(() => {
    if (!auth) return
    loadOrders()
    const id = setInterval(loadOrders, 5000)
    return () => clearInterval(id)
  }, [auth, loadOrders])

  /* ── Avança status ───────────────────────────────────────────── */
  async function advanceStatus(order: Order) {
    const next = NEXT_STATUS[order.status]
    if (!next) return
    setLoading(true)
    const res = await fetch(`/api/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type':'application/json', 'x-admin-pin': pin },
      body: JSON.stringify({ status: next }),
    })
    if (res.ok) {
      setMsg(`✓ Pedido ${order.id.slice(0,8)} → ${STATUS_LABEL[next]}`)
      loadOrders()
    } else {
      setMsg('Erro ao atualizar status')
    }
    setLoading(false)
    setTimeout(() => setMsg(''), 3000)
  }

  /* ── Cancela pedido ──────────────────────────────────────────── */
  async function cancelOrder(order: Order) {
    if (!confirm('Cancelar este pedido?')) return
    const res = await fetch(`/api/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type':'application/json', 'x-admin-pin': pin },
      body: JSON.stringify({ status: 'cancelado' }),
    })
    if (res.ok) { setMsg('Pedido cancelado.'); loadOrders() }
    setTimeout(() => setMsg(''), 3000)
  }

  /* ── Envia GPS do motoboy ────────────────────────────────────── */
  async function sendGPS(orderId: string) {
    if (!lat || !lng) return
    await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type':'application/json', 'x-admin-pin': pin },
      body: JSON.stringify({ status: 'a_caminho', motoboy_lat: parseFloat(lat), motoboy_lng: parseFloat(lng) }),
    })
    setMsg('GPS atualizado!'); setGpsId(null)
    setTimeout(() => setMsg(''), 3000)
    loadOrders()
  }

  /* ── Tela de login ───────────────────────────────────────────── */
  if (!auth) {
    return (
      <div style={{ minHeight:'100svh', background:C.bg, display:'flex', alignItems:'center', justifyContent:'center', padding:'1.5rem' }}>
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;700&family=Space+Mono&display=swap" rel="stylesheet" />
        <div style={{ width:'100%', maxWidth:360, background:C.card, border:`1px solid ${C.border}`, borderRadius:20, padding:'2rem 1.75rem', backdropFilter:'blur(32px)' }}>
          <div style={{ textAlign:'center', marginBottom:'1.5rem' }}>
            <div style={{ fontSize:'2.5rem' }}>🍫</div>
            <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, fontSize:'1.2rem', color:'#fff', marginTop:8 }}>Painel Admin</div>
            <div style={{ fontFamily:"'Space Mono',monospace", fontSize:'.65rem', color:C.gold, letterSpacing:'.18em', marginTop:4 }}>AÇAÍ TRUFADO</div>
          </div>
          <input
            type="password"
            inputMode="numeric"
            placeholder="PIN de acesso"
            value={pin}
            onChange={e => setPin(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && setAuth(true)}
            style={{
              width:'100%', padding:'14px 1rem', borderRadius:10,
              background:'rgba(255,255,255,.06)', border:`1px solid ${C.border}`,
              color:'#fff', fontFamily:"'Space Mono',monospace", fontSize:'1rem',
              outline:'none', marginBottom:'1rem', textAlign:'center', letterSpacing:'.2em',
            }}
          />
          <button
            onClick={() => setAuth(true)}
            style={{ width:'100%', padding:'14px', borderRadius:10, border:'none', background:C.primary, color:'#fff', fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, fontSize:'.95rem', cursor:'pointer', boxShadow:`0 4px 20px ${C.glow}` }}
          >
            Entrar →
          </button>
        </div>
      </div>
    )
  }

  /* ── Painel principal ────────────────────────────────────────── */
  return (
    <div style={{ minHeight:'100svh', background:C.bg, padding:'1.5rem', fontFamily:"'Space Grotesk',sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=Space+Mono&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ maxWidth:700, margin:'0 auto 2rem', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:'1rem' }}>
        <div>
          <div style={{ fontFamily:"'Space Mono',monospace", fontSize:'.6rem', letterSpacing:'.22em', color:C.gold, textTransform:'uppercase' }}>Admin</div>
          <h1 style={{ fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, fontSize:'1.5rem', color:'#fff', margin:0 }}>Pedidos Ativos</h1>
        </div>
        <div style={{ display:'flex', gap:'.75rem', alignItems:'center' }}>
          {msg && <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.68rem', color:C.gold, letterSpacing:'.08em' }}>{msg}</span>}
          <button onClick={loadOrders} style={{ padding:'8px 16px', borderRadius:8, border:`1px solid ${C.border}`, background:'rgba(255,255,255,.06)', color:C.muted, cursor:'pointer', fontSize:'.82rem' }}>
            ↻ Atualizar
          </button>
          <button onClick={() => setAuth(false)} style={{ padding:'8px 16px', borderRadius:8, border:`1px solid ${C.border}`, background:'rgba(255,0,0,.1)', color:'#ff6b6b', cursor:'pointer', fontSize:'.82rem' }}>
            Sair
          </button>
        </div>
      </div>

      {/* Pedidos */}
      <div style={{ maxWidth:700, margin:'0 auto', display:'flex', flexDirection:'column', gap:'1rem' }}>
        {orders.length === 0 && (
          <div style={{ textAlign:'center', padding:'3rem', color:C.soft, fontFamily:"'Space Mono',monospace", fontSize:'.75rem', letterSpacing:'.1em' }}>
            Nenhum pedido ativo no momento.
          </div>
        )}

        {orders.map(order => (
          <div
            key={order.id}
            style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:16, padding:'1.25rem 1.5rem', backdropFilter:'blur(24px)' }}
          >
            {/* Top row */}
            <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:'.75rem', marginBottom:'1rem' }}>
              <div>
                <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.58rem', color:C.soft, letterSpacing:'.1em' }}>
                  #{order.id.slice(0,8).toUpperCase()} · {new Date(order.created_at).toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' })}
                </span>
                <div style={{ fontWeight:700, color:'#fff', fontSize:'1rem', marginTop:2 }}>
                  {order.items.tamanho} · {order.items.creme}
                </div>
                {order.items.coberturas.length > 0 && (
                  <div style={{ fontSize:'.78rem', color:C.muted, marginTop:2 }}>{order.items.coberturas.join(' · ')}</div>
                )}
                {order.items.frutas.length > 0 && (
                  <div style={{ fontSize:'.78rem', color:C.muted }}>{order.items.frutas.join(' · ')}</div>
                )}
                {order.obs && (
                  <div style={{ fontSize:'.78rem', color:C.gold, marginTop:4 }}>📝 {order.obs}</div>
                )}
              </div>
              <div style={{ textAlign:'right' }}>
                <div style={{
                  display:'inline-block', padding:'4px 12px', borderRadius:20,
                  background:`${STATUS_COLOR[order.status] ?? '#888'}22`,
                  border:`1px solid ${STATUS_COLOR[order.status] ?? '#888'}`,
                  color: STATUS_COLOR[order.status] ?? '#888',
                  fontFamily:"'Space Mono',monospace", fontSize:'.62rem', letterSpacing:'.08em',
                }}>
                  {STATUS_LABEL[order.status]}
                </div>
                <div style={{ fontWeight:700, color:C.gold, marginTop:6 }}>R$ {order.total.toFixed(2)}</div>
              </div>
            </div>

            {/* Ações */}
            <div style={{ display:'flex', gap:'.6rem', flexWrap:'wrap' }}>
              {NEXT_STATUS[order.status] && (
                <button
                  onClick={() => advanceStatus(order)}
                  disabled={loading}
                  style={{ padding:'9px 18px', borderRadius:8, border:'none', background:C.primary, color:'#fff', fontWeight:700, fontSize:'.82rem', cursor:'pointer', letterSpacing:'.06em', boxShadow:`0 2px 12px ${C.glow}` }}
                >
                  → {STATUS_LABEL[NEXT_STATUS[order.status]!]}
                </button>
              )}

              {(order.status === 'pronto' || order.status === 'a_caminho') && (
                <button
                  onClick={() => setGpsId(gpsId === order.id ? null : order.id)}
                  style={{ padding:'9px 16px', borderRadius:8, border:`1px solid ${C.border}`, background:'rgba(59,130,246,.15)', color:'#60a5fa', fontSize:'.82rem', cursor:'pointer' }}
                >
                  📍 GPS Motoboy
                </button>
              )}

              {!['entregue','cancelado'].includes(order.status) && (
                <button
                  onClick={() => cancelOrder(order)}
                  style={{ padding:'9px 16px', borderRadius:8, border:'1px solid rgba(239,68,68,.3)', background:'rgba(239,68,68,.08)', color:'#ef4444', fontSize:'.82rem', cursor:'pointer' }}
                >
                  ✕ Cancelar
                </button>
              )}
            </div>

            {/* GPS input */}
            {gpsId === order.id && (
              <div style={{ marginTop:'1rem', padding:'1rem', background:'rgba(59,130,246,.08)', border:'1px solid rgba(59,130,246,.25)', borderRadius:10, display:'flex', gap:'.6rem', flexWrap:'wrap', alignItems:'flex-end' }}>
                <div>
                  <label style={{ fontFamily:"'Space Mono',monospace", fontSize:'.58rem', color:C.soft, letterSpacing:'.1em', display:'block', marginBottom:4 }}>LATITUDE</label>
                  <input value={lat} onChange={e => setLat(e.target.value)} placeholder="-23.5505" style={{ padding:'8px 12px', borderRadius:8, border:`1px solid ${C.border}`, background:'rgba(255,255,255,.06)', color:'#fff', fontFamily:"'Space Mono',monospace", fontSize:'.82rem', outline:'none', width:140 }} />
                </div>
                <div>
                  <label style={{ fontFamily:"'Space Mono',monospace", fontSize:'.58rem', color:C.soft, letterSpacing:'.1em', display:'block', marginBottom:4 }}>LONGITUDE</label>
                  <input value={lng} onChange={e => setLng(e.target.value)} placeholder="-46.6333" style={{ padding:'8px 12px', borderRadius:8, border:`1px solid ${C.border}`, background:'rgba(255,255,255,.06)', color:'#fff', fontFamily:"'Space Mono',monospace", fontSize:'.82rem', outline:'none', width:140 }} />
                </div>
                <button onClick={() => sendGPS(order.id)} style={{ padding:'9px 18px', borderRadius:8, border:'none', background:'#3b82f6', color:'#fff', fontWeight:700, fontSize:'.82rem', cursor:'pointer' }}>
                  Enviar
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
