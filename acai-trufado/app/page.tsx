"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import GlassCard from "@/components/GlassCard";
import NavBar from "@/components/NavBar";
import OrderForm from "@/app/OrderForm";
import TrackingModal from "@/app/TrackingModal";
import type { Order } from "@/lib/types";

const ParticleCanvas = dynamic(() => import("@/components/ParticleCanvas"), { ssr: false });
const WireframeTerrain = dynamic(() => import("@/components/WireframeTerrain"), { ssr: false });

// ── hooks ────────────────────────────────────────────────────────
function useParallax(m = 0.18) {
  const [off, setOff] = useState(0);
  useEffect(() => {
    const fn = () => setOff(window.scrollY * m);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, [m]);
  return off;
}

function useFadeIn() {
  const ref = useRef<HTMLDivElement>(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setV(true); obs.disconnect(); } },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, v };
}

// ── Brand colors (extraídas da logo) ─────────────────────────────
const C = {
  bg:          "#160230",
  primary:     "#e91e8c",     // rosa quente da logo
  primaryGlow: "rgba(233, 30, 140, 0.35)",
  gold:        "#f5a623",     // dourado de "Trufado"
  goldLight:   "#ffd166",
  violet:      "#2e0a55",     // roxo card
  textMuted:   "rgba(230, 185, 255, 0.72)",
  textSoft:    "rgba(220, 170, 255, 0.48)",
  pinkLight:   "#f9a8d4",
  border:      "rgba(233, 30, 140, 0.2)",
};

// ── Produtos reais (baseados nas fotos) ──────────────────────────
const CREMES = [
  { name: "Chocolate Belga", desc: "Creme escuro intenso feito com chocolate premium", color: "#5c2d0a", accent: "#c8702a", emoji: "🍫" },
  { name: "Chocolate Branco", desc: "Creme suave e cremoso de chocolate branco", color: "#3d2060", accent: "#f5e6c8", emoji: "🤍" },
  { name: "Morango Trufado", desc: "Creme rosado com sabor intenso de morango", color: "#6b0a35", accent: "#f9a8d4", emoji: "🍓" },
  { name: "Combinados", desc: "Dois cremes juntos no mesmo pote", color: "#2e0a55", accent: C.gold, emoji: "✨" },
];

const ETAPAS = [
  {
    tag: "01 — TAMANHO",
    title: "Escolha o Pote",
    desc: "Pote P · Pote M · Pote G · Barca",
    detail: "Do copo ao tamanho família.",
    icon: "🥤",
  },
  {
    tag: "02 — CREME",
    title: "Creme Trufado",
    desc: "Choc. Belga · Choc. Branco · Morango · Combinados",
    detail: "O segredo está no creme artesanal.",
    icon: "🍫",
  },
  {
    tag: "03 — CROCANTE",
    title: "Coberturas",
    desc: "Granola · Amendoim · Paçoca · Bis · Kit-Kat · Ovomaltine",
    detail: "Texturas que fazem a diferença.",
    icon: "✨",
  },
  {
    tag: "04 — FRESCOR",
    title: "Frutas Frescas",
    desc: "Morango · Banana · Kiwi · Manga · Uva · Framboesa",
    detail: "Cortadas na hora do pedido.",
    icon: "🍓",
  },
];

const STATS = [
  { value: "400+", label: "Potes entregues" },
  { value: "4",   label: "Cremes trufados" },
  { value: "4.9★", label: "Avaliação" },
];

// ── Sparkle decoration ───────────────────────────────────────────
function Sparkle({ x, y, delay = 0, gold = false }: { x: string; y: string; delay?: number; gold?: boolean }) {
  return (
    <span style={{
      position: "absolute", left: x, top: y, fontSize: "0.75rem",
      animation: `twinkle 2.5s ease-in-out ${delay}s infinite`,
      color: gold ? C.gold : C.primary,
      pointerEvents: "none", userSelect: "none",
    }}>★</span>
  );
}

export default function Home() {
  const heroParallax = useParallax();
  const s1 = useFadeIn(), s2 = useFadeIn(), s3 = useFadeIn(), s4 = useFadeIn();
  const [typed,         setTyped]         = useState("");
  const [userId,        setUserId]        = useState("");
  const [showForm,      setShowForm]      = useState(false);
  const [activeOrder,   setActiveOrder]   = useState<Order | null>(null);

  // Gera/recupera userId anônimo do localStorage
  useEffect(() => {
    let id = localStorage.getItem("acai_user_id");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("acai_user_id", id); }
    setUserId(id);
  }, []);

  // loadData: retoma rastreamento se houver pedido ativo ao recarregar a página
  const loadData = useCallback(async (uid: string) => {
    const lastId = localStorage.getItem("lastOrderId");
    if (!lastId) return;
    try {
      const res  = await fetch(`/api/orders/active/${uid}`);
      if (!res.ok) return;
      const order: Order | null = await res.json();
      if (order) setActiveOrder(order);
    } catch { /* rede */ }
  }, []);

  useEffect(() => {
    if (userId) loadData(userId);
  }, [userId, loadData]);

  // Typewriter
  useEffect(() => {
    const words = ["NO POTE.", "TRUFADO.", "DA EDUARDA.", "IRRESISTÍVEL."];
    let wi = 0, ci = 0, del = false;
    let t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const w = words[wi];
      if (!del) {
        setTyped(w.slice(0, ci + 1)); ci++;
        if (ci === w.length) { del = true; t = setTimeout(tick, 2000); return; }
      } else {
        setTyped(w.slice(0, ci - 1)); ci--;
        if (ci === 0) { del = false; wi = (wi + 1) % words.length; }
      }
      t = setTimeout(tick, del ? 55 : 95);
    };
    t = setTimeout(tick, 700);
    return () => clearTimeout(t);
  }, []);

  const hr = (color = C.border) => <div style={{ width: "100%", height: "1px", background: color }} />;

  const fadeStyle = (visible: boolean, delay = 0) => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(32px)",
    transition: `opacity 0.75s ease ${delay}s, transform 0.75s ease ${delay}s`,
  });

  return (
    <div style={{ background: C.bg, minHeight: "100vh" }}>
      <NavBar />

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section style={{ position: "relative", minHeight: "100svh", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", padding: "80px 1.5rem 3rem" }}>
        <ParticleCanvas />

        {/* nebula glow — violeta quente como na logo */}
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 75% 65% at 50% 45%, rgba(90, 14, 160, 0.5) 0%, rgba(22, 2, 48, 0) 70%)", pointerEvents: "none", zIndex: 1 }} />

        {/* sparkles decorativos da logo */}
        <div style={{ position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none" }}>
          <Sparkle x="8%"  y="20%" delay={0}   gold />
          <Sparkle x="88%" y="15%" delay={0.6} />
          <Sparkle x="5%"  y="65%" delay={1.2} />
          <Sparkle x="92%" y="60%" delay={0.3} gold />
          <Sparkle x="15%" y="82%" delay={1.8} gold />
          <Sparkle x="80%" y="78%" delay={0.9} />
          <Sparkle x="50%" y="10%" delay={1.4} gold />
        </div>

        <div style={{ position: "relative", zIndex: 2, textAlign: "center", transform: `translateY(${heroParallax}px)`, maxWidth: "780px", width: "100%" }}>

          {/* eyebrow */}
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.65rem", letterSpacing: "0.28em", color: C.pinkLight, textTransform: "uppercase", marginBottom: "1.25rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "12px" }}>
            <span style={{ display: "inline-block", width: "28px", height: "1px", background: C.primary }} />
            Açaí Trufado No Pote
            <span style={{ display: "inline-block", width: "28px", height: "1px", background: C.primary }} />
          </div>

          {/* headline */}
          <h1 style={{ fontFamily: "var(--font-swiss)", fontSize: "clamp(3rem, 11vw, 6.5rem)", fontWeight: 700, lineHeight: 0.95, letterSpacing: "-0.04em", color: "#fff", marginBottom: "0.3rem" }}>
            AÇAÍ
          </h1>

          {/* typewriter — dourado como na logo */}
          <h2 style={{ fontFamily: "var(--font-swiss)", fontSize: "clamp(2rem, 7.5vw, 4.5rem)", fontWeight: 700, lineHeight: 1.0, letterSpacing: "-0.03em", marginBottom: "0.5rem", minHeight: "1.15em", background: `linear-gradient(135deg, ${C.gold} 0%, ${C.goldLight} 50%, ${C.gold} 100%)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
            {typed}<span style={{ animation: "blink 1s step-end infinite", WebkitTextFillColor: C.primary }}>|</span>
          </h2>

          {/* sub tagline */}
          <p style={{ fontFamily: "var(--font-swiss)", fontSize: "clamp(0.95rem, 2.5vw, 1.1rem)", color: C.textMuted, marginBottom: "2rem", fontWeight: 300, letterSpacing: "0.02em" }}>
            Cremes trufados artesanais · Pote na medida certa
          </p>

          {/* glass vision card */}
          <GlassCard className="mb-8 mx-auto" style={{ maxWidth: "520px", padding: "1.4rem 1.8rem" }}>
            <p style={{ fontFamily: "var(--font-swiss)", fontSize: "clamp(0.88rem, 2.2vw, 1rem)", color: C.textMuted, lineHeight: 1.75, fontWeight: 300 }}>
              Monte seu pote com o creme trufado que você escolher,{" "}
              <strong style={{ color: C.pinkLight, fontWeight: 600 }}>pague via Pix</strong>{" "}
              e acompanhe a preparação em tempo real.
            </p>
          </GlassCard>

          {/* CTAs */}
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              onClick={() => setShowForm(true)}
              style={{ fontFamily: "var(--font-swiss)", fontWeight: 700, fontSize: "0.92rem", letterSpacing: "0.08em", textTransform: "uppercase", color: "#fff", background: C.primary, padding: "15px 36px", borderRadius: "10px", border: "none", cursor: "pointer", transition: "transform 0.15s, box-shadow 0.2s", boxShadow: `0 4px 20px ${C.primaryGlow}` }}
              onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.04)"; e.currentTarget.style.boxShadow = `0 6px 32px rgba(233,30,140,0.55)`; }}
              onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)";   e.currentTarget.style.boxShadow = `0 4px 20px ${C.primaryGlow}`; }}
            >
              🍫 Montar Meu Pote
            </button>
            <Link
              href="#cremes"
              style={{ fontFamily: "var(--font-swiss)", fontWeight: 500, fontSize: "0.92rem", letterSpacing: "0.08em", textTransform: "uppercase", color: C.textMuted, border: `1px solid ${C.border}`, padding: "15px 36px", borderRadius: "10px", textDecoration: "none", transition: "border-color 0.2s, color 0.2s" }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.primary; e.currentTarget.style.color = C.pinkLight; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border;  e.currentTarget.style.color = C.textMuted; }}
            >
              Ver Cardápio
            </Link>
          </div>
        </div>

        {/* scroll cue */}
        <div style={{ position: "absolute", bottom: "2rem", left: "50%", transform: "translateX(-50%)", zIndex: 2, display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.58rem", letterSpacing: "0.22em", color: C.textSoft, textTransform: "uppercase" }}>Rolar</span>
          <div style={{ width: "1px", height: "44px", background: `linear-gradient(to bottom, ${C.primary}, transparent)`, animation: "float 2s ease-in-out infinite" }} />
        </div>
      </section>

      {/* ── STATS ─────────────────────────────────────────────── */}
      <section ref={s1.ref} style={{ padding: "3.5rem 1.5rem", position: "relative", zIndex: 2, ...fadeStyle(s1.v) }}>
        <div style={{ maxWidth: "860px", margin: "0 auto" }}>
          {hr()}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "2rem", padding: "2.5rem 0" }}>
            {STATS.map((s) => (
              <div key={s.label} style={{ textAlign: "center" }}>
                <div style={{ fontFamily: "var(--font-swiss)", fontSize: "clamp(2rem, 6vw, 3rem)", fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1, background: `linear-gradient(135deg, ${C.gold}, ${C.goldLight})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>{s.value}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.68rem", letterSpacing: "0.15em", color: C.textSoft, textTransform: "uppercase", marginTop: "0.5rem" }}>{s.label}</div>
              </div>
            ))}
          </div>
          {hr(`rgba(233, 30, 140, 0.25)`)}
        </div>
      </section>

      {/* ── CREMES TRUFADOS ───────────────────────────────────── */}
      <section id="cremes" ref={s2.ref} style={{ padding: "4rem 1.5rem", position: "relative", zIndex: 2, ...fadeStyle(s2.v, 0.05) }}>
        <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
          <div style={{ marginBottom: "2.5rem", textAlign: "center" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.65rem", letterSpacing: "0.22em", color: C.primary, textTransform: "uppercase", display: "block", marginBottom: "0.6rem" }}>— Nosso carro-chefe</span>
            <h2 style={{ fontFamily: "var(--font-swiss)", fontSize: "clamp(1.8rem, 5vw, 2.8rem)", fontWeight: 700, letterSpacing: "-0.03em", color: "#fff", lineHeight: 1.05 }}>
              Cremes Trufados<br />
              <span style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldLight})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>Artesanais</span>
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
            {CREMES.map((c) => (
              <GlassCard key={c.name} hoverTilt style={{ padding: "1.75rem 1.5rem", borderColor: `${c.accent}22` }}>
                <div style={{ fontSize: "2.2rem", marginBottom: "1rem" }}>{c.emoji}</div>
                <h3 style={{ fontFamily: "var(--font-swiss)", fontSize: "1.1rem", fontWeight: 700, color: "#fff", marginBottom: "0.5rem", letterSpacing: "-0.02em" }}>{c.name}</h3>
                <p style={{ fontFamily: "var(--font-swiss)", fontSize: "0.82rem", color: C.textMuted, lineHeight: 1.6 }}>{c.desc}</p>
                <div style={{ marginTop: "1.25rem", height: "3px", borderRadius: "2px", background: `linear-gradient(90deg, ${c.accent}, ${c.color})` }} />
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ── COMO MONTAR — 4 ETAPAS ────────────────────────────── */}
      <section id="cardápio" ref={s3.ref} style={{ padding: "4rem 1.5rem 5rem", position: "relative", zIndex: 2, ...fadeStyle(s3.v, 0.05) }}>
        <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
          <div style={{ marginBottom: "2.5rem", display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.65rem", letterSpacing: "0.2em", color: C.primary, textTransform: "uppercase", display: "block", marginBottom: "0.5rem" }}>— Monte o seu</span>
              <h2 style={{ fontFamily: "var(--font-swiss)", fontSize: "clamp(1.8rem, 5vw, 2.8rem)", fontWeight: 700, letterSpacing: "-0.03em", color: "#fff", lineHeight: 1.1 }}>
                4 etapas,<br />1 pote perfeito
              </h2>
            </div>
            <button onClick={() => setShowForm(true)} style={{ fontFamily: "var(--font-mono)", fontSize: "0.7rem", letterSpacing: "0.15em", color: C.pinkLight, textDecoration: "none", textTransform: "uppercase", background: "none", border: "none", cursor: "pointer" }}>
              Começar agora →
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
            {ETAPAS.map((item, i) => (
              <GlassCard key={item.tag} hoverTilt style={{ padding: "1.75rem 1.5rem" }}>
                {/* step number — dourado */}
                <div style={{ fontFamily: "var(--font-swiss)", fontSize: "3rem", fontWeight: 700, lineHeight: 1, color: "rgba(245, 166, 35, 0.12)", letterSpacing: "-0.06em", marginBottom: "0.25rem" }}>
                  0{i + 1}
                </div>
                <div style={{ fontSize: "1.8rem", marginBottom: "0.75rem" }}>{item.icon}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.58rem", letterSpacing: "0.2em", color: C.primary, textTransform: "uppercase", marginBottom: "0.4rem" }}>{item.tag}</div>
                <h3 style={{ fontFamily: "var(--font-swiss)", fontSize: "1.15rem", fontWeight: 700, color: "#fff", marginBottom: "0.6rem", letterSpacing: "-0.02em" }}>{item.title}</h3>
                <p style={{ fontFamily: "var(--font-swiss)", fontSize: "0.8rem", color: C.textMuted, lineHeight: 1.65, marginBottom: "0.75rem" }}>{item.desc}</p>
                <p style={{ fontFamily: "var(--font-mono)", fontSize: "0.66rem", color: C.pinkLight, letterSpacing: "0.04em", opacity: 0.75 }}>{item.detail}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      </section>

      {/* ── WIREFRAME TERRAIN ─────────────────────────────────── */}
      <div style={{ position: "relative", height: "200px", zIndex: 2, overflow: "hidden" }}>
        <WireframeTerrain />
        <div style={{ position: "absolute", top: "50%", left: "1.5rem", right: "1.5rem", height: "1px", background: `rgba(233, 30, 140, 0.2)`, pointerEvents: "none" }} />
      </div>

      {/* ── COMO FUNCIONA — PIX + RASTREIO ────────────────────── */}
      <section ref={s4.ref} style={{ padding: "5rem 1.5rem", position: "relative", zIndex: 2, ...fadeStyle(s4.v) }}>
        <div style={{ maxWidth: "860px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "2rem" }}>

          <GlassCard style={{ padding: "1.75rem 2rem" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "1.25rem", flexWrap: "wrap" }}>
              <div style={{ fontSize: "2.5rem", flexShrink: 0 }}>⚡</div>
              <div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.6rem", letterSpacing: "0.18em", color: C.gold, textTransform: "uppercase", marginBottom: "0.4rem" }}>Pagamento</div>
                <h3 style={{ fontFamily: "var(--font-swiss)", fontSize: "1.1rem", fontWeight: 700, color: "#fff", marginBottom: "0.5rem" }}>Pix instantâneo e seguro</h3>
                <p style={{ fontFamily: "var(--font-swiss)", fontSize: "0.85rem", color: C.textMuted, lineHeight: 1.7 }}>QR Code gerado na hora. A confirmação é automática via webhook — zero risco de comprovante falso. Seu pote começa a ser preparado assim que o Pix cai.</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard style={{ padding: "1.75rem 2rem" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "1.25rem", flexWrap: "wrap" }}>
              <div style={{ fontSize: "2.5rem", flexShrink: 0 }}>📍</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: "0.6rem", letterSpacing: "0.18em", color: C.gold, textTransform: "uppercase", marginBottom: "0.4rem" }}>Retirada</div>
                <h3 style={{ fontFamily: "var(--font-swiss)", fontSize: "1.1rem", fontWeight: 700, color: "#fff", marginBottom: "0.5rem" }}>Acompanhe ao vivo e busque no horário</h3>
                <p style={{ fontFamily: "var(--font-swiss)", fontSize: "0.85rem", color: C.textMuted, lineHeight: 1.7 }}>Você recebe atualização em tempo real. Quando o status mudar para <strong style={{ color: C.pinkLight }}>Pronto</strong>, é só chamar um mototaxi e buscar.</p>
                <div style={{ marginTop: "1rem", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {["Recebido", "Preparando", "Pronto 🍫"].map((s, i) => (
                    <span key={s} style={{ fontFamily: "var(--font-mono)", fontSize: "0.6rem", letterSpacing: "0.08em", padding: "5px 12px", borderRadius: "6px", background: i === 2 ? "rgba(233,30,140,0.15)" : "rgba(255,255,255,0.04)", border: `1px solid ${i === 2 ? C.primary : C.border}`, color: i === 2 ? C.pinkLight : C.textSoft, textTransform: "uppercase" }}>{s}</span>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>
      </section>

      {/* ── CTA FINAL ─────────────────────────────────────────── */}
      <section style={{ padding: "6rem 1.5rem", position: "relative", zIndex: 2, textAlign: "center", overflow: "hidden" }}>
        {/* blob quente */}
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: "700px", height: "340px", background: "radial-gradient(ellipse, rgba(140, 0, 80, 0.28) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{ position: "relative" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🍫</div>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.65rem", letterSpacing: "0.28em", color: C.pinkLight, textTransform: "uppercase", display: "block", marginBottom: "1.25rem" }}>— Pronto para começar?</span>
          <h2 style={{ fontFamily: "var(--font-swiss)", fontSize: "clamp(2rem, 7vw, 4rem)", fontWeight: 700, letterSpacing: "-0.04em", color: "#fff", marginBottom: "0.75rem", lineHeight: 1.05 }}>
            Seu açaí trufado<br />
            <span style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldLight})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>em minutos.</span>
          </h2>
          <p style={{ fontFamily: "var(--font-swiss)", fontSize: "1rem", color: C.textMuted, marginBottom: "2.5rem", fontWeight: 300 }}>Monte, pague via Pix, acompanhe ao vivo.</p>
          <button
            onClick={() => setShowForm(true)}
            style={{ fontFamily: "var(--font-swiss)", fontWeight: 700, fontSize: "1.05rem", letterSpacing: "0.08em", textTransform: "uppercase", color: "#fff", background: C.primary, padding: "18px 52px", borderRadius: "12px", border: "none", cursor: "pointer", display: "inline-block", transition: "transform 0.15s, box-shadow 0.2s", boxShadow: `0 6px 28px ${C.primaryGlow}` }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = "scale(1.05)"; e.currentTarget.style.boxShadow = "0 8px 44px rgba(233,30,140,0.55)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = "scale(1)";   e.currentTarget.style.boxShadow = `0 6px 28px ${C.primaryGlow}`; }}
          >
            🍫 Montar Meu Pote →
          </button>
        </div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer style={{ borderTop: `1px solid ${C.border}`, padding: "2rem 1.5rem", position: "relative", zIndex: 2, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "1rem" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
          <span style={{ fontFamily: "var(--font-swiss)", fontWeight: 700, fontSize: "0.95rem", color: "#fff" }}>AÇAÍ</span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.62rem", color: C.gold, letterSpacing: "0.14em" }}>TRUFADO</span>
        </div>
        <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.6rem", letterSpacing: "0.12em", color: C.textSoft, textTransform: "uppercase" }}>© 2025 Eduarda Almeida · Todos os direitos reservados</span>
        <a href="/admin.html" style={{ fontFamily: "var(--font-mono)", fontSize: "0.6rem", letterSpacing: "0.12em", color: C.textSoft, textDecoration: "none", textTransform: "uppercase", transition: "color 0.2s" }} onMouseEnter={(e) => (e.currentTarget.style.color = C.pinkLight)} onMouseLeave={(e) => (e.currentTarget.style.color = C.textSoft)}>
          Admin →
        </a>
      </footer>

      {/* ── MODAIS ────────────────────────────────────────────── */}
      {showForm && (
        <OrderForm
          userId={userId}
          onOrder={(order) => { setShowForm(false); setActiveOrder(order); }}
          onCancel={() => setShowForm(false)}
        />
      )}
      {activeOrder && !showForm && (
        <TrackingModal
          order={activeOrder}
          onClose={() => setActiveOrder(null)}
        />
      )}
    </div>
  );
}
