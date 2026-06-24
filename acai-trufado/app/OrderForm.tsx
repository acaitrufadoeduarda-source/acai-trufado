'use client'

import { useState } from 'react'
import { Order, PRICE } from '@/lib/types'

const C = {
  bg:      '#160230',
  card:    'rgba(46,10,85,0.92)',
  primary: '#e91e8c',
  gold:    '#f5a623',
  muted:   'rgba(230,185,255,0.72)',
  soft:    'rgba(220,170,255,0.48)',
  border:  'rgba(233,30,140,0.22)',
  glow:    'rgba(233,30,140,0.35)',
}

const TAMANHOS  = [
  { key:'P',     emoji:'🥤', label:'Pote P',    desc:'Perfeito pra você'       },
  { key:'M',     emoji:'🍶', label:'Pote M',    desc:'Tamanho ideal'           },
  { key:'G',     emoji:'🪣', label:'Pote G',    desc:'Para compartilhar'        },
  { key:'Barca', emoji:'⛵', label:'Barca',     desc:'A festa toda'            },
]
const CREMES    = [
  { key:'Chocolate Belga',  emoji:'🍫', desc:'Intenso e escuro'  },
  { key:'Chocolate Branco', emoji:'🤍', desc:'Suave e cremoso'   },
  { key:'Morango Trufado',  emoji:'🍓', desc:'Rosado e perfumado'},
  { key:'Combinados',       emoji:'✨', desc:'Dois juntos!'      },
]
const COBERTURAS = ['Granola','Amendoim','Paçoca','Bis','Kit-Kat','Ovomaltine']
const FRUTAS     = ['Morango','Banana','Kiwi','Manga','Uva','Framboesa']

interface Props {
  userId:   string
  onOrder:  (order: Order) => void
  onCancel: () => void
}

type Step = 'tamanho' | 'creme' | 'coberturas' | 'frutas' | 'confirmar'
const STEPS: Step[] = ['tamanho', 'creme', 'coberturas', 'frutas', 'confirmar']

export default function OrderForm({ userId, onOrder, onCancel }: Props) {
  const [step,        setStep]       = useState<Step>('tamanho')
  const [tamanho,     setTamanho]    = useState('')
  const [creme,       setCreme]      = useState('')
  const [coberturas,  setCoberturas] = useState<string[]>([])
  const [frutas,      setFrutas]     = useState<string[]>([])
  const [obs,         setObs]        = useState('')
  const [loading,     setLoading]    = useState(false)
  const [error,       setError]      = useState('')

  const stepIndex = STEPS.indexOf(step)
  const total     = PRICE[tamanho] ?? 0

  function toggleArr(arr: string[], set: (v: string[]) => void, val: string) {
    set(arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val])
  }

  async function submitOrder() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/orders', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ user_id: userId, items: { tamanho, creme, coberturas, frutas }, obs }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      const created: Order = await res.json()
      onOrder(created)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  /* ── Render helpers ─────────────────────────────────────────── */
  function Chip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
    return (
      <button
        onClick={onClick}
        style={{
          fontFamily:   "'Space Grotesk',sans-serif",
          fontSize:     '.82rem',
          fontWeight:   selected ? 700 : 400,
          padding:      '8px 16px',
          borderRadius: 10,
          border:       `1px solid ${selected ? C.primary : C.border}`,
          background:   selected ? 'rgba(233,30,140,0.2)' : 'rgba(255,255,255,.04)',
          color:        selected ? '#fff' : C.muted,
          cursor:       'pointer',
          transition:   'all .15s',
        }}
      >
        {label}
      </button>
    )
  }

  return (
    <div
      style={{
        position:'fixed', inset:0, zIndex:200,
        display:'flex', alignItems:'flex-end', justifyContent:'center',
        background:'rgba(12,1,30,0.85)', backdropFilter:'blur(8px)',
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div style={{
        width:'100%', maxWidth:'520px', maxHeight:'92svh', overflowY:'auto',
        background:C.card, borderRadius:'20px 20px 0 0',
        border:`1px solid ${C.border}`, borderBottom:'none',
        padding:'0 0 2rem', backdropFilter:'blur(32px)',
      }}>

        {/* Handle */}
        <div style={{ display:'flex', justifyContent:'center', padding:'12px 0 4px' }}>
          <div style={{ width:40, height:4, borderRadius:2, background:'rgba(255,255,255,.18)' }} />
        </div>

        {/* Header */}
        <div style={{ padding:'1rem 1.5rem .5rem', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div>
            <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.58rem', letterSpacing:'.2em', color:C.gold, textTransform:'uppercase' }}>
              {stepIndex + 1} / {STEPS.length}
            </span>
            <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, fontSize:'1.2rem', color:'#fff', marginTop:2 }}>
              {{ tamanho:'Escolha o Pote', creme:'Creme Trufado', coberturas:'Coberturas', frutas:'Frutas Frescas', confirmar:'Confirmar Pedido' }[step]}
            </div>
          </div>
          <button onClick={onCancel} style={{ background:'rgba(255,255,255,.08)', border:'none', borderRadius:8, color:C.muted, fontSize:'1.1rem', padding:'6px 10px', cursor:'pointer' }}>✕</button>
        </div>

        {/* Progress bar */}
        <div style={{ height:2, margin:'0 1.5rem .75rem', background:'rgba(255,255,255,.08)', borderRadius:2 }}>
          <div style={{ height:'100%', width:`${((stepIndex+1)/STEPS.length)*100}%`, background:C.primary, borderRadius:2, transition:'width .3s ease' }} />
        </div>

        <div style={{ padding:'0 1.5rem' }}>

          {/* ── STEP: Tamanho ─────────────────────────────────── */}
          {step === 'tamanho' && (
            <div style={{ display:'grid', gap:'.75rem' }}>
              {TAMANHOS.map(t => (
                <button
                  key={t.key}
                  onClick={() => setTamanho(t.key)}
                  style={{
                    display:'flex', alignItems:'center', gap:'1rem',
                    padding:'1rem 1.25rem', borderRadius:14,
                    border:`1px solid ${tamanho === t.key ? C.primary : C.border}`,
                    background: tamanho === t.key ? 'rgba(233,30,140,.15)' : 'rgba(255,255,255,.04)',
                    cursor:'pointer', textAlign:'left', width:'100%',
                    transition:'all .15s',
                    boxShadow: tamanho === t.key ? `0 0 20px ${C.glow}` : 'none',
                  }}
                >
                  <span style={{ fontSize:'2rem' }}>{t.emoji}</span>
                  <div>
                    <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, color:'#fff', fontSize:'.95rem' }}>{t.label}</div>
                    <div style={{ fontFamily:"'Space Grotesk',sans-serif", color:C.muted, fontSize:'.78rem' }}>{t.desc}</div>
                  </div>
                  <div style={{ marginLeft:'auto', fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, color:C.gold, fontSize:'1rem' }}>
                    R$ {PRICE[t.key]}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* ── STEP: Creme ───────────────────────────────────── */}
          {step === 'creme' && (
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'.75rem' }}>
              {CREMES.map(c => (
                <button
                  key={c.key}
                  onClick={() => setCreme(c.key)}
                  style={{
                    padding:'1.25rem 1rem', borderRadius:14,
                    border:`1px solid ${creme === c.key ? C.primary : C.border}`,
                    background: creme === c.key ? 'rgba(233,30,140,.15)' : 'rgba(255,255,255,.04)',
                    cursor:'pointer', textAlign:'center',
                    boxShadow: creme === c.key ? `0 0 20px ${C.glow}` : 'none',
                    transition:'all .15s',
                  }}
                >
                  <div style={{ fontSize:'2rem', marginBottom:6 }}>{c.emoji}</div>
                  <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontWeight:600, color:'#fff', fontSize:'.85rem' }}>{c.key}</div>
                  <div style={{ fontFamily:"'Space Grotesk',sans-serif", color:C.muted, fontSize:'.72rem', marginTop:2 }}>{c.desc}</div>
                </button>
              ))}
            </div>
          )}

          {/* ── STEP: Coberturas ──────────────────────────────── */}
          {step === 'coberturas' && (
            <>
              <p style={{ fontFamily:"'Space Grotesk',sans-serif", color:C.muted, fontSize:'.85rem', marginBottom:'1rem' }}>
                Escolha quantas quiser (ou pule)
              </p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:'.5rem' }}>
                {COBERTURAS.map(c => <Chip key={c} label={c} selected={coberturas.includes(c)} onClick={() => toggleArr(coberturas, setCoberturas, c)} />)}
              </div>
            </>
          )}

          {/* ── STEP: Frutas ──────────────────────────────────── */}
          {step === 'frutas' && (
            <>
              <p style={{ fontFamily:"'Space Grotesk',sans-serif", color:C.muted, fontSize:'.85rem', marginBottom:'1rem' }}>
                Cortadas na hora (opcional)
              </p>
              <div style={{ display:'flex', flexWrap:'wrap', gap:'.5rem' }}>
                {FRUTAS.map(f => <Chip key={f} label={f} selected={frutas.includes(f)} onClick={() => toggleArr(frutas, setFrutas, f)} />)}
              </div>
            </>
          )}

          {/* ── STEP: Confirmar ───────────────────────────────── */}
          {step === 'confirmar' && (
            <div style={{ display:'flex', flexDirection:'column', gap:'.75rem' }}>
              {/* Resumo */}
              {(([
                ['🥤', 'Tamanho', tamanho],
                ['🍫', 'Creme',   creme],
                ...(coberturas.length ? [['✨', 'Coberturas', coberturas.join(', ')]] : []),
                ...(frutas.length     ? [['🍓', 'Frutas',     frutas.join(', ')]]     : []),
              ]) as [string, string, string][]).map(([icon, key, val]) => (
                <div key={key} style={{ display:'flex', gap:10, padding:'.75rem 1rem', background:'rgba(255,255,255,.04)', borderRadius:10, border:`1px solid ${C.border}` }}>
                  <span>{icon}</span>
                  <span style={{ fontFamily:"'Space Mono',monospace", fontSize:'.68rem', color:C.soft, minWidth:90 }}>{key}</span>
                  <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:'.85rem', color:'#fff' }}>{val}</span>
                </div>
              ))}

              {/* Obs */}
              <textarea
                placeholder="Alguma observação? (opcional)"
                value={obs}
                onChange={e => setObs(e.target.value)}
                rows={2}
                style={{
                  fontFamily: "'Space Grotesk',sans-serif", fontSize:'.85rem',
                  background:'rgba(255,255,255,.05)', border:`1px solid ${C.border}`,
                  borderRadius:10, color:'#fff', padding:'.75rem 1rem',
                  resize:'none', outline:'none', width:'100%',
                }}
              />

              {/* Total */}
              <div style={{ display:'flex', justifyContent:'space-between', padding:'.75rem 1rem', background:'rgba(245,166,35,.08)', border:`1px solid rgba(245,166,35,.25)`, borderRadius:10 }}>
                <span style={{ fontFamily:"'Space Grotesk',sans-serif", color:C.muted }}>Total</span>
                <span style={{ fontFamily:"'Space Grotesk',sans-serif", fontWeight:700, fontSize:'1.1rem', color:C.gold }}>R$ {total.toFixed(2)}</span>
              </div>

              {error && (
                <div style={{ fontFamily:"'Space Grotesk',sans-serif", fontSize:'.82rem', color:'#ff6b6b', padding:'.6rem 1rem', background:'rgba(255,0,0,.08)', borderRadius:8 }}>
                  {error}
                </div>
              )}
            </div>
          )}

          {/* ── Navegação ─────────────────────────────────────── */}
          <div style={{ display:'flex', gap:'.75rem', marginTop:'1.5rem' }}>
            {stepIndex > 0 && (
              <button
                onClick={() => setStep(STEPS[stepIndex - 1])}
                style={{ flex:1, padding:'14px', borderRadius:10, border:`1px solid ${C.border}`, background:'rgba(255,255,255,.04)', color:C.muted, fontFamily:"'Space Grotesk',sans-serif", fontWeight:600, cursor:'pointer' }}
              >
                ← Voltar
              </button>
            )}
            {step !== 'confirmar' ? (
              <button
                onClick={() => setStep(STEPS[stepIndex + 1])}
                disabled={(step === 'tamanho' && !tamanho) || (step === 'creme' && !creme)}
                style={{
                  flex:1, padding:'14px', borderRadius:10, border:'none',
                  background: ((step === 'tamanho' && !tamanho) || (step === 'creme' && !creme)) ? 'rgba(233,30,140,.3)' : C.primary,
                  color:'#fff', fontFamily:"'Space Grotesk',sans-serif", fontWeight:700,
                  fontSize:'1rem', cursor:'pointer', letterSpacing:'.06em',
                  boxShadow:`0 4px 20px ${C.glow}`,
                }}
              >
                Próximo →
              </button>
            ) : (
              <button
                onClick={submitOrder}
                disabled={loading}
                style={{
                  flex:1, padding:'16px', borderRadius:10, border:'none',
                  background: loading ? 'rgba(233,30,140,.4)' : C.primary,
                  color:'#fff', fontFamily:"'Space Grotesk',sans-serif", fontWeight:700,
                  fontSize:'1rem', cursor: loading ? 'not-allowed' : 'pointer',
                  letterSpacing:'.06em', boxShadow:`0 4px 24px ${C.glow}`,
                }}
              >
                {loading ? 'Enviando…' : '🍫 Confirmar e Pagar →'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
