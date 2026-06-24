'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { Order, OrderStatus, STATUS_LABEL, STATUS_STEP, TERMINAL_STATUS } from '@/lib/types'

/* ── Paleta de cores (evita Tailwind dinâmico) ───────────────────── */
const C = {
  bg:       '#160230',
  card:     'rgba(46,10,85,0.92)',
  primary:  '#e91e8c',
  gold:     '#f5a623',
  muted:    'rgba(230,185,255,0.72)',
  soft:     'rgba(220,170,255,0.48)',
  border:   'rgba(233,30,140,0.22)',
  glow:     'rgba(233,30,140,0.35)',
}

const STEPS: { key: OrderStatus; icon: string; label: string }[] = [
  { key: 'pendente',   icon: '⚡', label: 'Pix'       },
  { key: 'pago',       icon: '✓',  label: 'Confirmado' },
  { key: 'preparando', icon: '🍫', label: 'Preparo'    },
  { key: 'pronto',     icon: '✅', label: 'Pronto'     },
  { key: 'a_caminho',  icon: '🏍️', label: 'A caminho'  },
  { key: 'entregue',   icon: '🎉', label: 'Entregue'   },
]

interface Props {
  order:   Order
  onClose: () => void
}

export default function TrackingModal({ order: initialOrder, onClose }: Props) {
  const [order,    setOrder]    = useState<Order>(initialOrder)
  const [closing,  setClosing]  = useState(false)
  const [mapReady, setMapReady] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const mapRef      = useRef<HTMLDivElement>(null)
  const leafletRef  = useRef<unknown>(null)
  const markerRef   = useRef<unknown>(null)

  /* ── updateTrackUI ─────────────────────────────────────────────── */
  const updateTrackUI = useCallback((updated: Order) => {
    setOrder(updated)

    // Atualiza marcador no mapa se coordenadas disponíveis
    if (updated.motoboy_lat && updated.motoboy_lng && leafletRef.current) {
      const L = leafletRef.current as typeof import('leaflet')
      const map = leafletRef.current as ReturnType<typeof L.map>
      const latLng = L.latLng(updated.motoboy_lat, updated.motoboy_lng)
      if (markerRef.current) {
        (markerRef.current as ReturnType<typeof L.marker>).setLatLng(latLng)
      } else {
        markerRef.current = L.marker(latLng, {
          icon: L.divIcon({
            html: '<div style="font-size:28px;line-height:1">🏍️</div>',
            className: '',
            iconSize:   [32, 32],
            iconAnchor: [16, 16],
          }),
        }).addTo(map as Parameters<ReturnType<typeof L.marker>['addTo']>[0])
      }
      ;(map as ReturnType<typeof L.map>).setView(latLng, 15)
    }

    // Terminal → encerrar polling e fechar modal após 5s
    if (TERMINAL_STATUS.includes(updated.status)) {
      stopTracking()
      localStorage.removeItem('lastOrderId')
      setTimeout(() => {
        setClosing(true)
        setTimeout(onClose, 600)
      }, 5000)
    }
  }, [onClose])

  /* ── checkStatus (polling) ─────────────────────────────────────── */
  const checkStatus = useCallback(async (orderId: string) => {
    try {
      const res = await fetch(`/api/orders/active/${order.user_id}`)
      if (!res.ok) return
      const data: Order | null = await res.json()
      if (data && data.id === orderId) updateTrackUI(data)
    } catch { /* rede indisponível, tenta na próxima rodada */ }
  }, [order.user_id, updateTrackUI])

  /* ── startTracking ─────────────────────────────────────────────── */
  const startTracking = useCallback((orderId: string) => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    intervalRef.current = setInterval(() => checkStatus(orderId), 3000)
  }, [checkStatus])

  /* ── stopTracking ──────────────────────────────────────────────── */
  const stopTracking = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }

  /* ── Inicia polling + Supabase Realtime ────────────────────────── */
  useEffect(() => {
    localStorage.setItem('lastOrderId', order.id)
    startTracking(order.id)

    // Supabase Realtime — streaming de GPS do motoboy
    const channel = supabase
      .channel(`order:${order.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${order.id}` },
        (payload) => updateTrackUI(payload.new as Order)
      )
      .subscribe()

    return () => {
      stopTracking()
      supabase.removeChannel(channel)
    }
  }, [order.id, startTracking, updateTrackUI])

  /* ── Leaflet map (lazy load client-side) ───────────────────────── */
  useEffect(() => {
    if (!mapRef.current || mapReady) return

    import('leaflet').then((L) => {
      // Ícone padrão via CDN (evita problema de assets do Webpack)
      L.Icon.Default.mergeOptions({
        iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl:'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      })

      const map = L.map(mapRef.current!, {
        center:        [-23.5505, -46.6333], // São Paulo default
        zoom:          13,
        zoomControl:   true,
        attributionControl: false,
      })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map)
      leafletRef.current = map as unknown
      setMapReady(true)

      // Se já há coordenadas, posiciona imediatamente
      if (order.motoboy_lat && order.motoboy_lng) {
        const latlng = L.latLng(order.motoboy_lat, order.motoboy_lng)
        markerRef.current = L.marker(latlng, {
          icon: L.divIcon({ html: '<div style="font-size:28px">🏍️</div>', className: '', iconSize: [32,32], iconAnchor: [16,16] }),
        }).addTo(map)
        map.setView(latlng, 15)
      }
    })
  }, [mapReady, order.motoboy_lat, order.motoboy_lng])

  /* ── Computed ──────────────────────────────────────────────────── */
  const step    = STATUS_STEP[order.status]
  const label   = STATUS_LABEL[order.status]
  const isPix   = order.status === 'pendente'
  const hasGPS  = order.status === 'a_caminho' && !!order.motoboy_lat
  const isTerminal = TERMINAL_STATUS.includes(order.status)

  return (
    <div
      style={{
        position:       'fixed',
        inset:          0,
        zIndex:         200,
        display:        'flex',
        alignItems:     'flex-end',
        justifyContent: 'center',
        background:     'rgba(12,1,30,0.85)',
        backdropFilter: 'blur(8px)',
        padding:        '0 0 env(safe-area-inset-bottom)',
        opacity:        closing ? 0 : 1,
        transition:     'opacity .5s ease',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) { setClosing(true); setTimeout(onClose,600) } }}
    >
      <div style={{
        width:           '100%',
        maxWidth:        '520px',
        maxHeight:       '92svh',
        overflowY:       'auto',
        background:      C.card,
        borderRadius:    '20px 20px 0 0',
        border:          `1px solid ${C.border}`,
        borderBottom:    'none',
        padding:         '0 0 2rem',
        backdropFilter:  'blur(32px)',
        transform:       closing ? 'translateY(100%)' : 'translateY(0)',
        transition:      'transform .45s cubic-bezier(.32,0,.67,0)',
      }}>

        {/* Handle */}
        <div style={{ display:'flex', justifyContent:'center', padding:'12px 0 4px' }}>
          <div style={{ width:40, height:4, borderRadius:2, background:'rgba(255,255,255,.18)' }} />
        </div>

        {/* Header */}
        <div style={{ padding:'1rem 1.5rem .75rem', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.6rem', letterSpacing:'.2em', color:C.gold, textTransform:'uppercase' }}>
              Pedido #{order.id.slice(0,8).toUpperCase()}
            </span>
            <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, fontSize:'1.1rem', color:'#fff', marginTop:2 }}>
              {label}
            </div>
          </div>
          <button
            onClick={() => { setClosing(true); setTimeout(onClose,600) }}
            style={{ background:'rgba(255,255,255,.08)', border:'none', borderRadius:8, color:C.muted, fontSize:'1.1rem', padding:'6px 10px', cursor:'pointer' }}
          >✕</button>
        </div>

        {/* Stepper */}
        {order.status !== 'cancelado' && (
          <div style={{ padding:'0 1.5rem 1.25rem', display:'flex', alignItems:'center', gap:0 }}>
            {STEPS.map((s, i) => {
              const done    = step > STATUS_STEP[s.key]
              const current = step === STATUS_STEP[s.key]
              return (
                <div key={s.key} style={{ display:'flex', alignItems:'center', flex: i < STEPS.length-1 ? 1 : undefined }}>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                    <div style={{
                      width:  current ? 36 : 28,
                      height: current ? 36 : 28,
                      borderRadius:'50%',
                      background: done || current ? C.primary : 'rgba(255,255,255,.08)',
                      border:     current ? `2px solid ${C.gold}` : 'none',
                      display:    'flex', alignItems:'center', justifyContent:'center',
                      fontSize:   current ? '1.1rem' : '.85rem',
                      boxShadow:  current ? `0 0 16px ${C.glow}` : 'none',
                      transition: 'all .3s ease',
                      flexShrink: 0,
                    }}>
                      {done ? '✓' : s.icon}
                    </div>
                    <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.5rem', color: current ? C.gold : done ? C.muted : C.soft, letterSpacing:'.06em', whiteSpace:'nowrap' }}>
                      {s.label}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div style={{ flex:1, height:1, background: done ? C.primary : 'rgba(255,255,255,.1)', margin:'0 4px', marginBottom:18, transition:'background .3s' }} />
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* Cancelado */}
        {order.status === 'cancelado' && (
          <div style={{ margin:'0 1.5rem 1.25rem', padding:'1rem 1.25rem', background:'rgba(180,0,60,.15)', border:'1px solid rgba(233,30,140,.3)', borderRadius:12, textAlign:'center' }}>
            <div style={{ fontSize:'2rem', marginBottom:4 }}>😔</div>
            <div style={{ fontFamily:"'Space Grotesk',sans-serif", color:'#fff', fontWeight:600 }}>Pedido cancelado</div>
            <div style={{ fontFamily:"'Space Grotesk',sans-serif", color:C.muted, fontSize:'.85rem', marginTop:4 }}>Entre em contato para mais informações.</div>
          </div>
        )}

        {/* QR Pix */}
        {isPix && order.pix_qr && (
          <div style={{ margin:'0 1.5rem 1.25rem', padding:'1.25rem', background:'rgba(255,255,255,.04)', border:`1px solid ${C.border}`, borderRadius:14, textAlign:'center' }}>
            <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.6rem', letterSpacing:'.2em', color:C.primary, textTransform:'uppercase', display:'block', marginBottom:'.75rem' }}>
              Pague via Pix para confirmar
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={order.pix_qr}
              alt="QR Code Pix"
              width={200}
              height={200}
              style={{ borderRadius:8, border:'4px solid #fff', margin:'0 auto .75rem', display:'block' }}
            />
            <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:'.82rem', color:C.muted, marginBottom:'.75rem' }}>
              ou copie o código abaixo
            </div>
            <div
              style={{ fontFamily:"'Space Mono',monospace", fontSize:'.65rem', color:C.gold, wordBreak:'break-all', padding:'.5rem .75rem', background:'rgba(245,166,35,.08)', borderRadius:8, cursor:'pointer' }}
              onClick={() => navigator.clipboard?.writeText(order.pix_code ?? '')}
              title="Clique para copiar"
            >
              {order.pix_code?.slice(0, 80)}…
              <span style={{ color:C.primary, marginLeft:8 }}>📋</span>
            </div>
            <div style={{ fontFamily:"'Space Mono',monospace", fontSize:'.58rem', color:C.soft, marginTop:'.6rem', letterSpacing:'.08em' }}>
              VERIFICANDO AUTOMATICAMENTE A CADA 3S
            </div>
          </div>
        )}

        {/* Resumo do pedido */}
        <div style={{ margin:'0 1.5rem', padding:'1rem 1.25rem', background:'rgba(255,255,255,.04)', border:`1px solid ${C.border}`, borderRadius:12 }}>
          <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.58rem', letterSpacing:'.18em', color:C.gold, textTransform:'uppercase', display:'block', marginBottom:'.6rem' }}>
            Resumo do pedido
          </span>
          <div style={{ display:'grid', gap:'.35rem' }}>
            {(([
              ['🥤 Tamanho', order.items.tamanho],
              ['🍫 Creme',   order.items.creme],
              ...(order.items.coberturas.length > 0 ? [['✨ Coberturas', order.items.coberturas.join(', ')]] : []),
              ...(order.items.frutas.length > 0      ? [['🍓 Frutas',    order.items.frutas.join(', ')]] : []),
            ]) as [string, string][]).map(([key, val]) => (
              <div key={key} style={{ display:'flex', gap:8, alignItems:'flex-start' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.68rem', color:C.soft, minWidth:100 }}>{key}</span>
                <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:'.82rem', color:'#fff' }}>{val}</span>
              </div>
            ))}
            {order.obs && (
              <div style={{ display:'flex', gap:8, alignItems:'flex-start' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.68rem', color:C.soft, minWidth:100 }}>📝 Obs</span>
                <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:'.82rem', color:C.muted }}>{order.obs}</span>
              </div>
            )}
          </div>
          <div style={{ marginTop:'.75rem', paddingTop:'.75rem', borderTop:`1px solid ${C.border}`, display:'flex', justifyContent:'space-between' }}>
            <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:'.85rem', color:C.muted }}>Total</span>
            <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:'1rem', fontWeight:700, color:C.gold }}>R$ {order.total.toFixed(2)}</span>
          </div>
        </div>

        {/* Mapa GPS */}
        {(hasGPS || order.status === 'a_caminho') && (
          <div style={{ margin:'1rem 1.5rem 0' }}>
            <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.6rem', letterSpacing:'.18em', color:C.primary, textTransform:'uppercase', display:'block', marginBottom:'.6rem' }}>
              📍 Localização do motoboy
            </span>
            <div
              ref={mapRef}
              style={{ height:200, borderRadius:12, overflow:'hidden', border:`1px solid ${C.border}` }}
            />
            {!mapReady && (
              <div style={{ height:200, borderRadius:12, background:'rgba(255,255,255,.04)', display:'flex', alignItems:'center', justifyContent:'center', marginTop:-200, position:'relative' }}>
                <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.65rem', color:C.soft, letterSpacing:'.1em' }}>Carregando mapa…</span>
              </div>
            )}
          </div>
        )}

        {/* Feedback terminal */}
        {isTerminal && (
          <div style={{ textAlign:'center', padding:'1.25rem 1.5rem 0', fontFamily:"'Space Mono',monospace", fontSize:'.62rem', color:C.soft, letterSpacing:'.1em' }}>
            {order.status === 'entregue' ? '🎉 Bom apetite! Esta janela fecha em 5s.' : 'Esta janela fecha em 5s.'}
          </div>
        )}
      </div>
    </div>
  )
}
